// One-time migration: copies images from server/uploads into MongoDB and rewrites
// every "/uploads/<file>" reference (products, categories, banners) to "/api/images/<id>".
// Safe to run more than once. The files on disk are NOT deleted – remove the folder yourself afterwards.
//   npm run migrate:images
import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';
import { connectDB } from './config/db.js';
import Image from './models/Image.js';
import Product from './models/Product.js';
import Category from './models/Category.js';
import Setting from './models/Setting.js';

const UPLOAD_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'uploads');
const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif' };

const cache = new Map(); // "/uploads/x.png" -> "/api/images/<id>"
let missing = 0;

async function convert(url) {
  if (typeof url !== 'string' || !url.startsWith('/uploads/')) return url;
  if (cache.has(url)) return cache.get(url);
  const file = path.join(UPLOAD_DIR, path.basename(url));
  const type = MIME[path.extname(file).toLowerCase()];
  if (!type || !fs.existsSync(file)) {
    console.warn(`  ! file not found, left unchanged: ${url}`);
    missing++;
    return url;
  }
  const data = fs.readFileSync(file);
  const img = await Image.create({ data, contentType: type, size: data.length, originalName: path.basename(file) });
  const newUrl = `/api/images/${img._id}`;
  cache.set(url, newUrl);
  console.log(`  ${url} -> ${newUrl}`);
  return newUrl;
}

await connectDB();
let docs = 0;

for (const p of await Product.find({ $or: [{ image: /^\/uploads\// }, { gallery: /^\/uploads\// }] })) {
  p.image = await convert(p.image);
  p.gallery = await Promise.all(p.gallery.map(convert));
  await p.save({ validateBeforeSave: false });
  docs++;
}
for (const c of await Category.find({ image: /^\/uploads\// })) {
  c.image = await convert(c.image);
  await c.save({ validateBeforeSave: false });
  docs++;
}
for (const s of await Setting.find({ 'banners.image': /^\/uploads\// })) {
  for (const b of s.banners) b.image = await convert(b.image);
  await s.save({ validateBeforeSave: false });
  docs++;
}

console.log(`\nDone. ${cache.size} image(s) moved into MongoDB, ${docs} record(s) updated${missing ? `, ${missing} missing file(s)` : ''}.`);
await mongoose.disconnect();
