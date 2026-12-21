import { Router } from 'express';
import Setting from '../models/Setting.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

const FIELDS = ['businessName', 'tagline', 'phone', 'whatsapp', 'email', 'address', 'mapUrl', 'businessHours', 'announcement'];

async function getSettings() {
  return Setting.findOneAndUpdate({ key: 'site' }, { $setOnInsert: { key: 'site' } }, { upsert: true, returnDocument: 'after' });
}

router.get('/', async (_req, res) => {
  res.json(await getSettings());
});

router.put('/', requireAdmin, async (req, res) => {
  const s = await getSettings();
  const b = req.body || {};
  for (const f of FIELDS) if (b[f] !== undefined) s[f] = String(b[f] ?? '').trim();
  if (b.whatsapp !== undefined) s.whatsapp = String(b.whatsapp).replace(/\D/g, '');
  if (Array.isArray(b.banners)) {
    s.banners = b.banners
      .slice(0, 8)
      .map((x) => ({
        image: String(x?.image || ''),
        title: String(x?.title || ''),
        subtitle: String(x?.subtitle || ''),
        link: String(x?.link || ''),
      }))
      .filter((x) => x.image || x.title);
  }
  await s.save();
  res.json(s);
});

export default router;
