import { Router } from 'express';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import { requireAdmin } from '../middleware/auth.js';
import { uniqueSlug, escapeRegex, toNumber, toBool, HttpError } from '../utils/helpers.js';

const router = Router();

const SORTS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  name: { name: 1 },
  popular: { views: -1, enquiryCount: -1 },
};

const FLAGS = {
  featured: { isFeatured: true },
  new: { isNewArrival: true },
  trending: { isTrending: true },
  rental: { rentalAvailable: true },
  offers: { $expr: { $gt: ['$mrp', '$price'] } },
};

const STOCK = ['in_stock', 'low_stock', 'out_of_stock', 'on_order'];

/** Hidden categories (and subcategories of hidden main categories) also hide their products from the public site. */
async function hiddenCategoryIds() {
  const cats = await Category.find({ $or: [{ isDeleted: true }, { isActive: false }] }, '_id').lean();
  const ids = cats.map((c) => c._id);
  const children = ids.length ? await Category.find({ parent: { $in: ids } }, '_id').lean() : [];
  return [...ids, ...children.map((c) => c._id)];
}

/** A main category covers its own products plus those of all its subcategories. */
async function categoryScope(cat) {
  if (cat.parent) return [cat._id];
  const children = await Category.find({ parent: cat._id }, '_id').lean();
  return [cat._id, ...children.map((c) => c._id)];
}

const CATEGORY_WITH_PARENT = { path: 'category', select: 'name slug parent', populate: { path: 'parent', select: 'name slug' } };

async function resolveCategory(value) {
  if (!value) return null;
  if (mongoose.isValidObjectId(value)) return Category.findById(value).lean();
  return Category.findOne({ slug: value }).lean();
}

/** Builds a Mongo filter from query string params shared by the public & admin lists. */
async function buildFilter(query, base) {
  const filter = { ...base };
  const and = [];
  const { q, category, minPrice, maxPrice, flag, stock, ids } = query;

  if (q && String(q).trim()) {
    const rx = new RegExp(escapeRegex(String(q).trim()), 'i');
    and.push({ $or: [{ name: rx }, { description: rx }, { brand: rx }, { modelNumber: rx }, { highlight: rx }, { tags: rx }] });
  }
  let cat = null;
  if (category) {
    cat = await resolveCategory(category);
    filter.category = cat ? { $in: await categoryScope(cat) } : new mongoose.Types.ObjectId(); // unknown category -> no results
  }
  const min = toNumber(minPrice);
  const max = toNumber(maxPrice);
  if (min !== undefined || max !== undefined) {
    filter.price = {};
    if (min !== undefined) filter.price.$gte = min;
    if (max !== undefined) filter.price.$lte = max;
  }
  if (flag && FLAGS[flag]) and.push(FLAGS[flag]);
  if (stock && STOCK.includes(stock)) filter.stockStatus = stock;
  if (stock === 'available') filter.stockStatus = { $ne: 'out_of_stock' };
  if (ids) {
    const list = String(ids).split(',').filter((id) => mongoose.isValidObjectId(id));
    filter._id = { $in: list };
  }
  if (and.length) filter.$and = and;
  return { filter, cat };
}

function paging(query) {
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 24, 1), 100);
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  return { limit, page, skip: (page - 1) * limit };
}

function pickProduct(body = {}) {
  const d = {};
  const str = (k, max) => {
    if (body[k] !== undefined) d[k] = String(body[k] ?? '').trim().slice(0, max);
  };
  str('name', 150);
  str('description', 5000);
  str('image', 1000);
  str('highlight', 200);
  str('brand', 80);
  str('modelNumber', 80);
  str('warranty', 120);

  if (body.price !== undefined) d.price = toNumber(body.price, null);
  if (body.mrp !== undefined) d.mrp = toNumber(body.mrp, null);
  if (body.rentPerDay !== undefined) d.rentPerDay = toNumber(body.rentPerDay, null);
  if (body.category !== undefined) d.category = mongoose.isValidObjectId(body.category) ? body.category : null;
  if (body.stockStatus !== undefined && STOCK.includes(body.stockStatus)) d.stockStatus = body.stockStatus;

  for (const k of ['isFeatured', 'isNewArrival', 'isTrending', 'isActive', 'rentalAvailable']) {
    if (body[k] !== undefined) d[k] = toBool(body[k]);
  }
  if (Array.isArray(body.gallery)) d.gallery = body.gallery.map(String).filter(Boolean).slice(0, 12);
  if (body.tags !== undefined) {
    const arr = Array.isArray(body.tags) ? body.tags : String(body.tags).split(',');
    d.tags = arr.map((t) => String(t).trim().toLowerCase()).filter(Boolean).slice(0, 20);
  }
  if (Array.isArray(body.specifications)) {
    d.specifications = body.specifications
      .map((s) => ({ key: String(s?.key || '').trim(), value: String(s?.value || '').trim() }))
      .filter((s) => s.key && s.value)
      .slice(0, 40);
  }
  return d;
}

async function findProductOr404(id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'Product not found');
  const p = await Product.findById(id);
  if (!p) throw new HttpError(404, 'Product not found');
  return p;
}

/* ================= Public ================= */

router.get('/', async (req, res) => {
  const base = { isDeleted: false, isActive: true };
  const { filter, cat } = await buildFilter(req.query, base);
  const hidden = await hiddenCategoryIds();
  const hiddenSet = new Set(hidden.map(String));
  if (!filter.category) filter.category = { $nin: hidden };
  else if (cat && hiddenSet.has(String(cat._id))) return res.json({ items: [], total: 0, page: 1, pages: 0, category: null });
  else if (filter.category.$in) filter.category.$in = filter.category.$in.filter((id) => !hiddenSet.has(String(id)));

  const { limit, page, skip } = paging(req.query);
  const sort = SORTS[req.query.sort] || SORTS.newest;
  const [items, total] = await Promise.all([
    Product.find(filter).populate('category', 'name slug').sort(sort).skip(skip).limit(limit).lean(),
    Product.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit), category: cat });
});

/* ================= Admin ================= */

router.get('/admin/list', requireAdmin, async (req, res) => {
  const status = req.query.status || 'active';
  const base =
    status === 'deleted' ? { isDeleted: true }
    : status === 'hidden' ? { isDeleted: false, isActive: false }
    : status === 'all' ? { isDeleted: false }
    : { isDeleted: false, isActive: true };
  const { filter } = await buildFilter(req.query, base);
  const { limit, page, skip } = paging(req.query);
  const sort = SORTS[req.query.sort] || (status === 'deleted' ? { deletedAt: -1 } : SORTS.newest);
  const [items, total] = await Promise.all([
    Product.find(filter).populate(CATEGORY_WITH_PARENT).sort(sort).skip(skip).limit(limit).lean(),
    Product.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

router.get('/admin/:id', requireAdmin, async (req, res) => {
  const p = await findProductOr404(req.params.id);
  res.json(p);
});

router.post('/', requireAdmin, async (req, res) => {
  const data = pickProduct(req.body);
  if (!data.name) throw new HttpError(400, 'Product name is required');
  if (data.price === null || data.price === undefined) throw new HttpError(400, 'Price is required');
  data.slug = await uniqueSlug(Product, data.name);
  const p = await Product.create(data);
  res.status(201).json(p);
});

router.put('/:id', requireAdmin, async (req, res) => {
  const p = await findProductOr404(req.params.id);
  const data = pickProduct(req.body);
  if (data.name !== undefined && !data.name) throw new HttpError(400, 'Product name is required');
  if (data.price === null) throw new HttpError(400, 'Price is required');
  if (data.name && data.name !== p.name) data.slug = await uniqueSlug(Product, data.name, p._id);
  Object.assign(p, data);
  await p.save();
  res.json(p);
});

// Quick toggles from the admin list (visibility, featured, stock ...)
router.patch('/:id', requireAdmin, async (req, res) => {
  const p = await findProductOr404(req.params.id);
  const data = pickProduct(req.body);
  delete data.name;
  Object.assign(p, data);
  await p.save();
  res.json(p);
});

// Soft delete
router.delete('/:id', requireAdmin, async (req, res) => {
  const p = await findProductOr404(req.params.id);
  p.isDeleted = true;
  p.deletedAt = new Date();
  await p.save();
  res.json({ message: 'Product moved to trash', product: p });
});

router.patch('/:id/restore', requireAdmin, async (req, res) => {
  const p = await findProductOr404(req.params.id);
  p.isDeleted = false;
  p.deletedAt = null;
  await p.save();
  res.json({ message: 'Product restored', product: p });
});

/* ================= Public detail (keep last) ================= */

router.get('/:idOrSlug', async (req, res) => {
  const { idOrSlug } = req.params;
  const match = mongoose.isValidObjectId(idOrSlug) ? { _id: idOrSlug } : { slug: idOrSlug };
  const product = await Product.findOneAndUpdate(
    { ...match, isDeleted: false, isActive: true },
    { $inc: { views: 1 } },
    { returnDocument: 'after' }
  )
    .populate({
      path: 'category',
      select: 'name slug isDeleted isActive parent',
      populate: { path: 'parent', select: 'name slug isDeleted isActive' },
    })
    .lean();
  const off = (c) => c && (c.isDeleted || !c.isActive);
  if (!product || off(product.category) || off(product.category?.parent)) {
    throw new HttpError(404, 'Product not found');
  }

  // Related: other products from the same main category (all its brands/subcategories)
  let relatedScope = [];
  if (product.category) {
    const main = product.category.parent || product.category;
    const hiddenSet = new Set((await hiddenCategoryIds()).map(String));
    relatedScope = (await categoryScope({ _id: main._id, parent: null })).filter((id) => !hiddenSet.has(String(id)));
  }
  const related = relatedScope.length
    ? await Product.find({ category: { $in: relatedScope }, _id: { $ne: product._id }, isDeleted: false, isActive: true })
        .sort({ isFeatured: -1, createdAt: -1 })
        .limit(8)
        .populate('category', 'name slug')
        .lean()
    : [];
  res.json({ product, related });
});

export default router;
