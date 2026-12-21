import { Router } from 'express';
import mongoose from 'mongoose';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { requireAdmin } from '../middleware/auth.js';
import { uniqueSlug, toBool, toNumber, HttpError } from '../utils/helpers.js';

const router = Router();

async function withProductCounts(categories, publicOnly) {
  const match = { isDeleted: false, category: { $in: categories.map((c) => c._id) } };
  if (publicOnly) match.isActive = true;
  const counts = await Product.aggregate([{ $match: match }, { $group: { _id: '$category', count: { $sum: 1 } } }]);
  const map = new Map(counts.map((c) => [String(c._id), c.count]));
  return categories.map((c) => ({ ...c, productCount: map.get(String(c._id)) || 0 }));
}

function pickCategory(body = {}) {
  const data = {};
  if (body.name !== undefined) data.name = String(body.name).trim();
  if (body.description !== undefined) data.description = String(body.description);
  if (body.image !== undefined) data.image = String(body.image);
  if (body.sortOrder !== undefined) data.sortOrder = toNumber(body.sortOrder, 0);
  if (body.isActive !== undefined) data.isActive = toBool(body.isActive);
  return data;
}

async function findCategoryOr404(id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'Category not found');
  const cat = await Category.findById(id);
  if (!cat) throw new HttpError(404, 'Category not found');
  return cat;
}

/* ---------- Public ---------- */

router.get('/', async (_req, res) => {
  const cats = await Category.find({ isDeleted: false, isActive: true }).sort({ sortOrder: 1, name: 1 }).lean();
  res.json(await withProductCounts(cats, true));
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
  data.slug = await uniqueSlug(Category, data.name);
  const cat = await Category.create(data);
  res.status(201).json(cat);
});

router.put('/:id', requireAdmin, async (req, res) => {
  const cat = await findCategoryOr404(req.params.id);
  const data = pickCategory(req.body);
  if (data.name !== undefined && !data.name) throw new HttpError(400, 'Category name is required');
  if (data.name && data.name !== cat.name) data.slug = await uniqueSlug(Category, data.name, cat._id);
  Object.assign(cat, data);
  await cat.save();
  res.json(cat);
});

// Soft delete
router.delete('/:id', requireAdmin, async (req, res) => {
  const cat = await findCategoryOr404(req.params.id);
  cat.isDeleted = true;
  cat.deletedAt = new Date();
  await cat.save();
  res.json({ message: 'Category moved to trash', category: cat });
});

router.patch('/:id/restore', requireAdmin, async (req, res) => {
  const cat = await findCategoryOr404(req.params.id);
  cat.isDeleted = false;
  cat.deletedAt = null;
  await cat.save();
  res.json({ message: 'Category restored', category: cat });
});

// Public: single category by slug (keep last so it does not shadow /admin/all)
router.get('/:slug', async (req, res) => {
  const cat = await Category.findOne({ slug: req.params.slug, isDeleted: false, isActive: true }).lean();
  if (!cat) throw new HttpError(404, 'Category not found');
  res.json(cat);
});

export default router;
