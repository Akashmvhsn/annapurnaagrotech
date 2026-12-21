import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { connectDB } from './config/db.js';
import authRoutes, { ensureAdmin } from './routes/auth.js';
import categoryRoutes from './routes/categories.js';
import productRoutes from './routes/products.js';
import enquiryRoutes from './routes/enquiries.js';
import settingRoutes from './routes/settings.js';
import { uploadRouter, imageRouter } from './routes/upload.js';
import statsRoutes from './routes/stats.js';
import { errorHandler, notFound } from './middleware/error.js';
import { verifyMailer } from './utils/mailer.js';

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing in server/.env');
  process.exit(1);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.set('trust proxy', 1);

const origins = (process.env.CLIENT_URL || '').split(',').map((s) => s.trim()).filter(Boolean);
app.use(cors({ origin: '*'}));
app.use(express.json({ limit: '1mb' }));

// Old disk uploads (before images moved into MongoDB) – served only if the folder still exists.
// Run `npm run migrate:images` to copy them into the database.
const LEGACY_UPLOADS = path.resolve(__dirname, '..', 'uploads');
if (fs.existsSync(LEGACY_UPLOADS)) app.use('/uploads', express.static(LEGACY_UPLOADS, { maxAge: '7d' }));

app.get('/api/health', (_req, res) => res.json({ ok: true, time: new Date().toISOString() }));
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/enquiries', enquiryRoutes);
app.use('/api/settings', settingRoutes);
app.use('/api/upload', uploadRouter);
app.use('/api/images', imageRouter);
app.use('/api/stats', statsRoutes);
app.use('/api', notFound);

// In production, serve the built React app from client/dist
const clientDist = path.resolve(__dirname, '..', '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^\/(?!api\/|uploads\/).*/, (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

app.use(errorHandler);

// Log stray async errors instead of letting one bad request take the whole server down
process.on('unhandledRejection', (err) => console.error('Unhandled error:', err));

const PORT = process.env.PORT || 5000;
connectDB()
  .then(ensureAdmin)
  .then(verifyMailer)
  .then(() => app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`)))
  .catch((err) => {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });
