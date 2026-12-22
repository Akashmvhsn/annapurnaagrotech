import { Router } from 'express';
import mongoose from 'mongoose';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { requireAdmin } from '../middleware/auth.js';
import { uniqueSlug, toBool, toNumber, HttpError } from '../utils/helpers.js';

const router = Router();

/**
 * Adds productCount to each category. A main category's count also includes
 * the products of its subcategories that are in the same list.
 */
async function withProductCounts(categories, publicOnly) {
  const match = { isDeleted: false, category: { $in: categories.map((c) => c._id) } };
  if (publicOnly) match.isActive = true;
  const counts = await Product.aggregate([{ $match: match }, { $group: { _id: '$category', count: { $sum: 1 } } }]);
  const direct = new Map(counts.map((c) => [String(c._id), c.count]));
  const total = new Map(direct);
  for (const c of categories) {
    if (!c.parent) continue;
    const p = String(c.parent);
    total.set(p, (total.get(p) || 0) + (direct.get(String(c._id)) || 0));
  }
  return categories.map((c) => ({ ...c, productCount: total.get(String(c._id)) || 0 }));
}

function pickCategory(body = {}) {
  const data = {};
  if (body.name !== undefined) data.name = String(body.name).trim();
  if (body.description !== undefined) data.description = String(body.description);
  if (body.image !== undefined) data.image = String(body.image);
  if (body.sortOrder !== undefined) data.sortOrder = toNumber(body.sortOrder, 0);
  if (body.isActive !== undefined) data.isActive = toBool(body.isActive);
  if (body.parent !== undefined) data.parent = body.parent ? String(body.parent) : null;
  return data;
}

async function findCategoryOr404(id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'Category not found');
  const cat = await Category.findById(id);
  if (!cat) throw new HttpError(404, 'Category not found');
  return cat;
}

/** Checks the chosen parent and returns it (or null for a main category). Only one level is allowed. */
async function validateParent(parentId, self) {
  if (!parentId) return null;
  if (!mongoose.isValidObjectId(parentId)) throw new HttpError(400, 'Invalid main category');
  if (self && String(self._id) === String(parentId)) throw new HttpError(400, 'A category cannot be inside itself');
  const parent = await Category.findOne({ _id: parentId, isDeleted: false }).lean();
  if (!parent) throw new HttpError(400, 'Main category not found');
  if (parent.parent) throw new HttpError(400, `"${parent.name}" is already a subcategory. Choose a main category.`);
  if (self && (await Category.exists({ parent: self._id, isDeleted: false }))) {
    throw new HttpError(400, `"${self.name}" has its own subcategories, so it cannot be moved under another category`);
  }
  return parent;
}

// Subcategory slugs include the main category, e.g. "brush-cutter-husqvarna"
const slugSource = (name, parent) => (parent ? `${parent.name} ${name}` : name);

/* ---------- Public ---------- */

router.get('/', async (_req, res) => {
  const cats = await Category.find({ isDeleted: false, isActive: true }).sort({ sortOrder: 1, name: 1 }).lean();
  // A subcategory is only shown while its main category is visible
  const visibleMain = new Set(cats.filter((c) => !c.parent).map((c) => String(c._id)));
  const list = cats.filter((c) => !c.parent || visibleMain.has(String(c.parent)));
  res.json(await withProductCounts(list, true));
});

/* ---------- Admin ---------- */

router.get('/admin/all', requireAdmin, async (req, res) => {
  const filter = req.query.status === 'deleted' ? { isDeleted: true } : { isDeleted: false };
  const cats = await Category.find(filter).sort({ sortOrder: 1, name: 1 }).lean();
  res.json(await withProductCounts(cats, false));
});

router.post('/', requireAdmin, async (req, res) => {
  const data = pickCategory(req.body);
  if (!data.name) throw new HttpError(400, 'Category name is required');
  const parent = await validateParent(data.parent);
  data.parent = parent ? parent._id : null;
  data.slug = await uniqueSlug(Category, slugSource(data.name, parent));
  const cat = await Category.create(data);
  res.status(201).json(cat);
});

router.put('/:id', requireAdmin, async (req, res) => {
  const cat = await findCategoryOr404(req.params.id);
  const data = pickCategory(req.body);
  if (data.name !== undefined && !data.name) throw new HttpError(400, 'Category name is required');

  const parentChanged = data.parent !== undefined && String(data.parent || '') !== String(cat.parent || '');
  let parent = null;
  if (parentChanged) {
    parent = await validateParent(data.parent, cat);
    data.parent = parent ? parent._id : null;
  } else {
    delete data.parent;
    if (cat.parent) parent = await Category.findById(cat.parent, 'name').lean();
  }
  const nameChanged = data.name && data.name !== cat.name;
  if (nameChanged || parentChanged) {
    data.slug = await uniqueSlug(Category, slugSource(data.name || cat.name, parent), cat._id);
  }
  Object.assign(cat, data);
  await cat.save();
  res.json(cat);
});

// Soft delete. A main category takes its subcategories to the trash with it.
router.delete('/:id', requireAdmin, async (req, res) => {
  const cat = await findCategoryOr404(req.params.id);
  const now = new Date();
  cat.isDeleted = true;
  cat.deletedAt = now;
  await cat.save();
  const { modifiedCount } = cat.parent
    ? { modifiedCount: 0 }
    : await Category.updateMany({ parent: cat._id, isDeleted: false }, { isDeleted: true, deletedAt: now });
  res.json({
    message: modifiedCount ? `Category and ${modifiedCount} subcategor${modifiedCount === 1 ? 'y' : 'ies'} moved to trash` : 'Category moved to trash',
    category: cat,
  });
});

router.patch('/:id/restore', requireAdmin, async (req, res) => {
  const cat = await findCategoryOr404(req.params.id);
  if (cat.parent) {
    const parent = await Category.findById(cat.parent, 'name isDeleted parent').lean();
    if (parent?.isDeleted) throw new HttpError(400, `Restore its main category "${parent.name}" first`);
    if (parent?.parent) throw new HttpError(400, `Its main category "${parent.name}" is now a subcategory itself. Move "${parent.name}" back to a main category first.`);
  }
  const deletedAt = cat.deletedAt;
  cat.isDeleted = false;
  cat.deletedAt = null;
  await cat.save();
  // Bring back the subcategories that were trashed together with it
  const { modifiedCount } = !cat.parent && deletedAt
    ? await Category.updateMany({ parent: cat._id, isDeleted: true, deletedAt }, { isDeleted: false, deletedAt: null })
    : { modifiedCount: 0 };
  res.json({
    message: modifiedCount ? `Category and ${modifiedCount} subcategor${modifiedCount === 1 ? 'y' : 'ies'} restored` : 'Category restored',
    category: cat,
  });
});

// Public: single category by slug (keep last so it does not shadow /admin/all)
router.get('/:slug', async (req, res) => {
  const cat = await Category.findOne({ slug: req.params.slug, isDeleted: false, isActive: true })
    .populate('parent', 'name slug isDeleted isActive')
    .lean();
  if (!cat || (cat.parent && (cat.parent.isDeleted || !cat.parent.isActive))) throw new HttpError(404, 'Category not found');
  res.json(cat);
});

export default router;
