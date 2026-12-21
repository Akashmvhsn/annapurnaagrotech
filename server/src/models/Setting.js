import mongoose from 'mongoose';

const bannerSchema = new mongoose.Schema(
  {
    image: { type: String, default: '' },
    title: { type: String, trim: true, default: '' },
    subtitle: { type: String, trim: true, default: '' },
    link: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

// Single document holding site-wide business settings
const settingSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'site', unique: true },
    businessName: { type: String, trim: true, default: 'Annapoorneshwari Agro Tech' },
    tagline: { type: String, trim: true, default: 'Quality agricultural machinery, parts & service' },
    phone: { type: String, trim: true, default: '' },
    whatsapp: { type: String, trim: true, default: '' }, // digits with country code, e.g. 919876543210
    email: { type: String, trim: true, default: '' },
    address: { type: String, trim: true, default: '' },
    mapUrl: { type: String, trim: true, default: '' },
    businessHours: { type: String, trim: true, default: 'Mon – Sat, 9:00 AM – 7:00 PM' },
    announcement: { type: String, trim: true, default: '' },
    banners: { type: [bannerSchema], default: [] },
  },
  { timestamps: true }
);

export default mongoose.model('Setting', settingSchema);
