import mongoose from 'mongoose';

const clientSchema = new mongoose.Schema({
  businessName: { type: String, required: true },
  ownerName: { type: String, required: true },
  email: { type: String, required: true },
  phone: { type: String, required: true },
  address: { type: String },
  gstNumber: { type: String },
  upiId: { type: String },
  bankName: { type: String },
  accountNumber: { type: String },
  ifscCode: { type: String },
  subscriptionPlan: { type: mongoose.Schema.Types.ObjectId, ref: 'SubscriptionPlan' },
  status: { type: String, enum: ['active', 'suspended', 'expired'], default: 'active' },
  subscriptionStart: { type: Date },
  subscriptionEnd: { type: Date },
  features: {
    billing: { type: Boolean, default: true },
    inventory: { type: Boolean, default: true },
    whatsapp: { type: Boolean, default: false },
    reports: { type: Boolean, default: true },
    multiUser: { type: Boolean, default: false },
  },
  maxStores: { type: Number, default: 1 },
  maxUsers: { type: Number, default: 3 },
  logo: { type: String },
  paymentQrCode: { type: String },
}, { timestamps: true });


export default mongoose.model('Client', clientSchema);
