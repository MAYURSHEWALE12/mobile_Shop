import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema({
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
  name: { type: String, required: true },
  phone: { type: String, required: true },
  email: { type: String },
  address: { type: String },
  gstNumber: { type: String },
  totalPurchases: { type: Number, default: 0 },
  totalAmount: { type: Number, default: 0 },
  lastPurchaseDate: { type: Date },
  notes: { type: String },
}, { timestamps: true });

customerSchema.index({ clientId: 1, phone: 1 });
customerSchema.index({ clientId: 1, name: 1 });

export default mongoose.model('Customer', customerSchema);
