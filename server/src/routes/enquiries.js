import { Router } from 'express';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import Enquiry from '../models/Enquiry.js';
import Product from '../models/Product.js';
import { requireAdmin } from '../middleware/auth.js';
import Setting from '../models/Setting.js';
import { escapeRegex, HttpError } from '../utils/helpers.js';
import { sendEnquiryEmail } from '../utils/mailer.js';

const router = Router();

const TYPES = ['quote', 'product', 'rental', 'service', 'suggestion', 'general'];
const STATUSES = ['new', 'contacted', 'closed'];

const submitLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 15,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many enquiries submitted. Please try again later or call us directly.' },
});

/* Public: anyone can send an enquiry / quote request / product suggestion (no login) */
router.post('/', submitLimiter, async (req, res) => {
  const b = req.body || {};
  const phone = String(b.phone || '').trim();
  if (!String(b.name || '').trim()) throw new HttpError(400, 'Please enter your name');
  if (!/^[+\d][\d\s-]{6,18}$/.test(phone)) throw new HttpError(400, 'Please enter a valid phone number');

  // Re-read items from DB so names/prices cannot be faked by the client
  const rawItems = Array.isArray(b.items) ? b.items.slice(0, 50) : [];
  const qtyById = new Map();
  for (const it of rawItems) {
    const id = String(it?.product || it?._id || '');
    if (mongoose.isValidObjectId(id)) qtyById.set(id, Math.min(Math.max(parseInt(it.qty, 10) || 1, 1), 999));
  }
  const products = qtyById.size
    ? await Product.find({ _id: { $in: [...qtyById.keys()] }, isDeleted: false }, 'name price').lean()
    : [];
  const items = products.map((p) => ({ product: p._id, name: p.name, price: p.price, qty: qtyById.get(String(p._id)) }));

  const enquiry = await Enquiry.create({
    type: TYPES.includes(b.type) ? b.type : items.length ? 'quote' : 'general',
    name: String(b.name).trim(),
    phone,
    email: b.email ? String(b.email) : '',
    location: b.location ? String(b.location) : '',
    message: b.message ? String(b.message) : '',
    items,
  });
  if (items.length) {
    await Product.updateMany({ _id: { $in: items.map((i) => i.product) } }, { $inc: { enquiryCount: 1 } });
  }
  // Email in the background so the customer is not kept waiting
  Setting.findOne({ key: 'site' }, 'businessName').lean()
    .then((s) => sendEnquiryEmail(enquiry, s?.businessName))
    .catch((err) => console.error('Enquiry email error:', err.message));
  res.status(201).json({ message: 'Thank you! Our team will contact you shortly.', id: enquiry._id });
});

/* Admin */
router.get('/', requireAdmin, async (req, res) => {
  const { status, type, q } = req.query;
  const filter = { isDeleted: req.query.deleted === 'true' };
  if (STATUSES.includes(status)) filter.status = status;
  if (TYPES.includes(type)) filter.type = type;
  if (q && String(q).trim()) {
    const rx = new RegExp(escapeRegex(String(q).trim()), 'i');
    filter.$or = [{ name: rx }, { phone: rx }, { location: rx }, { message: rx }, { 'items.name': rx }];
  }
  const limit = Math.min(parseInt(req.query.limit, 10) || 50, 200);
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const [items, total] = await Promise.all([
    Enquiry.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Enquiry.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

async function findEnquiryOr404(id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'Enquiry not found');
  const e = await Enquiry.findById(id);
  if (!e) throw new HttpError(404, 'Enquiry not found');
  return e;
}

router.patch('/:id', requireAdmin, async (req, res) => {
  const e = await findEnquiryOr404(req.params.id);
  if (STATUSES.includes(req.body?.status)) e.status = req.body.status;
  if (req.body?.adminNotes !== undefined) e.adminNotes = String(req.body.adminNotes);
  await e.save();
  res.json(e);
});

router.delete('/:id', requireAdmin, async (req, res) => {
  const e = await findEnquiryOr404(req.params.id);
  e.isDeleted = true;
  e.deletedAt = new Date();
  await e.save();
  res.json({ message: 'Enquiry moved to trash' });
});

router.patch('/:id/restore', requireAdmin, async (req, res) => {
  const e = await findEnquiryOr404(req.params.id);
  e.isDeleted = false;
  e.deletedAt = null;
  await e.save();
  res.json({ message: 'Enquiry restored' });
});

export default router;
