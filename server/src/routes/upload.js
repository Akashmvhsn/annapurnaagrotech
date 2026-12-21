import { Router } from 'express';
import multer from 'multer';
import mongoose from 'mongoose';
import { requireAdmin } from '../middleware/auth.js';
import { HttpError } from '../utils/helpers.js';
import Image from '../models/Image.js';

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];

// Files are kept in memory only long enough to be saved into MongoDB – nothing is written to disk
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 10 },
  fileFilter: (_req, file, cb) =>
    IMAGE_TYPES.includes(file.mimetype) ? cb(null, true) : cb(new HttpError(400, 'Only JPG, PNG, WEBP, GIF or AVIF images are allowed')),
});

/* POST /api/upload  (admin) → { urls: ['/api/images/<id>', ...] } */
export const uploadRouter = Router();

uploadRouter.post('/', requireAdmin, upload.array('images', 10), async (req, res) => {
  if (!req.files?.length) throw new HttpError(400, 'No image uploaded');
  const docs = await Image.insertMany(
    req.files.map((f) => ({ data: f.buffer, contentType: f.mimetype, size: f.size, originalName: f.originalname }))
  );
  res.status(201).json({ urls: docs.map((d) => `/api/images/${d._id}`) });
});

/* GET /api/images/:id  (public) → the image bytes */
export const imageRouter = Router();

imageRouter.get('/:id', async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'Image not found');
  // An image id never changes content, so browsers/CDNs can cache it for a long time
  const etag = `"${id}"`;
  if (req.headers['if-none-match'] === etag) return res.status(304).end();
  const img = await Image.findById(id, 'data contentType').lean();
  if (!img) throw new HttpError(404, 'Image not found');
  res.set({
    'Content-Type': img.contentType,
    'Cache-Control': 'public, max-age=31536000, immutable',
    ETag: etag,
  });
  res.send(img.data.buffer ? Buffer.from(img.data.buffer) : img.data);
});
