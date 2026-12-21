import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    name: String,
    price: Number,
    qty: { type: Number, default: 1, min: 1 },
  },
  { _id: false }
);

const enquirySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['quote', 'product', 'rental', 'service', 'suggestion', 'general'],
      default: 'general',
    },
    name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 100 },
    phone: { type: String, required: [true, 'Phone number is required'], trim: true, maxlength: 20 },
    email: { type: String, trim: true, lowercase: true, maxlength: 120, default: '' },
    location: { type: String, trim: true, maxlength: 150, default: '' },
    message: { type: String, trim: true, maxlength: 2000, default: '' },
    items: { type: [itemSchema], default: [] },
    status: { type: String, enum: ['new', 'contacted', 'closed'], default: 'new', index: true },
    adminNotes: { type: String, trim: true, maxlength: 2000, default: '' },
    // soft delete
    isDeleted: { type: Boolean, default: false, index: true },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.model('Enquiry', enquirySchema);
