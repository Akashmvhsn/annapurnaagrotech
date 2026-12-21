import mongoose from 'mongoose';

const specSchema = new mongoose.Schema(
  { key: { type: String, trim: true }, value: { type: String, trim: true } },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    // core fields
    name: { type: String, required: [true, 'Product name is required'], trim: true, maxlength: 150 },
    slug: { type: String, required: true, unique: true, index: true },
    description: { type: String, trim: true, maxlength: 5000, default: '' },
    price: { type: Number, required: [true, 'Price is required'], min: [0, 'Price cannot be negative'] },
    image: { type: String, default: '' },

    // extended catalogue fields
    highlight: { type: String, trim: true, maxlength: 200, default: '' }, // e.g. "25.4 cc (1.0 HP) 2-stroke petrol engine"
    mrp: { type: Number, min: 0, default: null }, // original price, shows discount when > price
    gallery: { type: [String], default: [] },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null, index: true },
    brand: { type: String, trim: true, maxlength: 80, default: '' },
    modelNumber: { type: String, trim: true, maxlength: 80, default: '' },
    specifications: { type: [specSchema], default: [] },
    warranty: { type: String, trim: true, maxlength: 120, default: '' },
    tags: { type: [String], default: [] },
    stockStatus: {
      type: String,
      enum: ['in_stock', 'low_stock', 'out_of_stock', 'on_order'],
      default: 'in_stock',
    },

    // merchandising flags
    isFeatured: { type: Boolean, default: false },
    isNewArrival: { type: Boolean, default: true },
    isTrending: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true }, // visible on public site

    // rental
    rentalAvailable: { type: Boolean, default: false },
    rentPerDay: { type: Number, min: 0, default: null },

    // analytics
    views: { type: Number, default: 0 },
    enquiryCount: { type: Number, default: 0 },

    // soft delete
    isDeleted: { type: Boolean, default: false, index: true },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

productSchema.index({ isDeleted: 1, isActive: 1, createdAt: -1 });

export default mongoose.model('Product', productSchema);
