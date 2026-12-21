import { Router } from 'express';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Enquiry from '../models/Enquiry.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAdmin, async (_req, res) => {
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [
    activeProducts, hiddenProducts, deletedProducts, outOfStock, categories,
    newEnquiries, totalEnquiries, enquiriesThisWeek, topViewed, topEnquired, recentEnquiries,
  ] = await Promise.all([
    Product.countDocuments({ isDeleted: false, isActive: true }),
    Product.countDocuments({ isDeleted: false, isActive: false }),
    Product.countDocuments({ isDeleted: true }),
    Product.countDocuments({ isDeleted: false, stockStatus: 'out_of_stock' }),
    Category.countDocuments({ isDeleted: false }),
    Enquiry.countDocuments({ isDeleted: false, status: 'new' }),
    Enquiry.countDocuments({ isDeleted: false }),
    Enquiry.countDocuments({ isDeleted: false, createdAt: { $gte: since } }),
    Product.find({ isDeleted: false }, 'name slug views price image').sort({ views: -1 }).limit(5).lean(),
    Product.find({ isDeleted: false, enquiryCount: { $gt: 0 } }, 'name slug enquiryCount price image').sort({ enquiryCount: -1 }).limit(5).lean(),
    Enquiry.find({ isDeleted: false }).sort({ createdAt: -1 }).limit(6).lean(),
  ]);
  res.json({
    activeProducts, hiddenProducts, deletedProducts, outOfStock, categories,
    newEnquiries, totalEnquiries, enquiriesThisWeek, topViewed, topEnquired, recentEnquiries,
  });
});

export default router;
