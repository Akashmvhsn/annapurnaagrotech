/**
 * Adds sample categories and products so the site is not empty on first run.
 * Safe to re-run: skips anything whose slug already exists.
 *   npm run seed
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import Category from './models/Category.js';
import Product from './models/Product.js';
import Setting from './models/Setting.js';
import { slugify } from './utils/helpers.js';

const categories = [
  'Chain Saws', 'Brush Cutter', 'Husqvarna', 'Sprayer', 'HTP Power Sprayer', 'Water Pump', 'Power Tools', 'Power Tiller',
];

const products = [
  { category: 'Brush Cutter', name: 'Brush Cutter 321R', brand: 'Husqvarna', highlight: '25.4 cc (1.0 HP) 2-stroke petrol engine', price: 11600, mrp: 12900, isFeatured: true, isTrending: true,
    specifications: [{ key: 'Engine', value: '25.4 cc, 2-stroke' }, { key: 'Power', value: '1.0 HP' }, { key: 'Fuel tank', value: '0.5 L' }, { key: 'Weight', value: '5.0 kg' }] },
  { category: 'Brush Cutter', name: 'Brush Cutter 531R', brand: 'Husqvarna', highlight: '33.6 cc (1.5 HP) 2-stroke petrol engine', price: 23875,
    specifications: [{ key: 'Engine', value: '33.6 cc, 2-stroke' }, { key: 'Power', value: '1.5 HP' }] },
  { category: 'Brush Cutter', name: 'Brush Cutter 541R', brand: 'Husqvarna', highlight: '41.5 cc (2.0 HP) 2-stroke petrol engine', price: 27675, mrp: 29500, isTrending: true,
    specifications: [{ key: 'Engine', value: '41.5 cc, 2-stroke' }, { key: 'Power', value: '2.0 HP' }] },
  { category: 'Brush Cutter', name: 'Back Pack Brush Cutter 331RB', brand: 'Husqvarna', highlight: '32.6 cc (1.3 HP) 2-stroke petrol engine', price: 21500, stockStatus: 'out_of_stock' },
  { category: 'Chain Saws', name: 'Petrol Chain Saw 58cc 22"', brand: 'EMAS', highlight: '58 cc 2-stroke engine, 22 inch guide bar', price: 8450, mrp: 9999, isFeatured: true, rentalAvailable: true, rentPerDay: 600 },
  { category: 'Sprayer', name: 'Battery Knapsack Sprayer 16L', brand: 'Generic', highlight: '12V 8Ah battery, 16 litre tank', price: 2650, mrp: 3200, isTrending: true },
  { category: 'HTP Power Sprayer', name: 'HTP Power Sprayer 3-Piston', brand: 'Generic', highlight: 'High pressure 3-piston pump, 25-30 L/min', price: 14500, rentalAvailable: true, rentPerDay: 800 },
  { category: 'Water Pump', name: 'Petrol Water Pump 2" x 2"', brand: 'Generic', highlight: '4-stroke 5.5 HP engine, 2 inch outlet', price: 12800, mrp: 14500, isFeatured: true },
  { category: 'Power Tiller', name: 'Mini Power Weeder 7 HP', brand: 'Generic', highlight: '7 HP petrol engine, adjustable tilling width', price: 48500, rentalAvailable: true, rentPerDay: 1500 },
];

async function run() {
  await connectDB();
  await Setting.findOneAndUpdate({ key: 'site' }, { $setOnInsert: { key: 'site' } }, { upsert: true });

  const catIds = {};
  for (const [i, name] of categories.entries()) {
    const slug = slugify(name);
    const cat = await Category.findOneAndUpdate(
      { slug },
      { $setOnInsert: { name, slug, sortOrder: i } },
      { upsert: true, returnDocument: 'after' }
    );
    catIds[name] = cat._id;
  }
  let added = 0;
  for (const p of products) {
    const slug = slugify(p.name);
    if (await Product.exists({ slug })) continue;
    await Product.create({ ...p, slug, category: catIds[p.category], description: `${p.name} by ${p.brand}. ${p.highlight}. Genuine product with warranty and after-sales service.`, warranty: '1 year manufacturer warranty' });
    added++;
  }
  console.log(`Seed complete: ${categories.length} categories ensured, ${added} products added.`);
  await mongoose.disconnect();
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
