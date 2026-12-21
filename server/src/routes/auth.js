import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import Admin from '../models/Admin.js';
import { requireAdmin, signToken } from '../middleware/auth.js';

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many login attempts. Please try again in 15 minutes.' },
});

router.post('/login', loginLimiter, async (req, res) => {
  const email = String(req.body?.email || '').toLowerCase().trim();
  const password = String(req.body?.password || '');
  if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });

  const admin = await Admin.findOne({ email });
  if (!admin || !(await admin.verifyPassword(password))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  admin.lastLoginAt = new Date();
  await admin.save();
  return res.json({ token: signToken(admin), admin });
});

router.get('/me', requireAdmin, (req, res) => res.json({ admin: req.admin }));

router.post('/change-password', requireAdmin, async (req, res) => {
  const { currentPassword = '', newPassword = '' } = req.body || {};
  if (String(newPassword).length < 6) {
    return res.status(400).json({ message: 'New password must be at least 6 characters' });
  }
  if (!(await req.admin.verifyPassword(String(currentPassword)))) {
    return res.status(400).json({ message: 'Current password is incorrect' });
  }
  req.admin.passwordHash = await Admin.hashPassword(String(newPassword));
  await req.admin.save();
  return res.json({ message: 'Password updated' });
});

/** Creates the first admin from .env if the collection is empty. */
export async function ensureAdmin() {
  if (await Admin.exists({})) return;
  const email = (process.env.ADMIN_EMAIL || 'admin@agro.com').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'Admin@123';
  await Admin.create({
    name: process.env.ADMIN_NAME || 'Admin',
    email,
    passwordHash: await Admin.hashPassword(password),
  });
  console.log(`Created default admin: ${email} (change the password after first login)`);
}

export default router;
