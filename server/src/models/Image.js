import mongoose from 'mongoose';

// Uploaded images are stored directly in MongoDB (max 5 MB each, well under the 16 MB document limit)
const imageSchema = new mongoose.Schema(
  {
    data: { type: Buffer, required: true },
    contentType: { type: String, required: true },
    size: { type: Number, required: true },
    originalName: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Image', imageSchema);
