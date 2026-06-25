import mongoose from 'mongoose';

const subscriptionPlanSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  code: { type: String, required: true, unique: true },
  price: { type: Number, required: true },
  durationMonths: { type: Number, default: 1 },
  features: {
    maxStores: { type: Number, default: 1 },
    maxUsers: { type: Number, default: 3 },
    billing: { type: Boolean, default: true },
    inventory: { type: Boolean, default: true },
    whatsapp: { type: Boolean, default: false },
    reports: { type: Boolean, default: true },
    multiUser: { type: Boolean, default: false },
    apiAccess: { type: Boolean, default: false },
    customBranding: { type: Boolean, default: false },
  },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

export default mongoose.model('SubscriptionPlan', subscriptionPlanSchema);
