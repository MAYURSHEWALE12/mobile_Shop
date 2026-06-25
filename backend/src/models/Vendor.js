import mongoose from 'mongoose';

const vendorSchema = new mongoose.Schema({
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
  name: { type: String, required: true },
  company: { type: String },
  phone: { type: String, required: true },
  email: { type: String },
  address: { type: String },
  gstNumber: { type: String },
  contactPerson: { type: String },
  paymentTerms: { type: String },
  outstandingBalance: { type: Number, default: 0 },
  totalPaid: { type: Number, default: 0 },
  totalDue: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

vendorSchema.index({ clientId: 1 });
vendorSchema.index({ clientId: 1, name: 1 });

export default mongoose.model('Vendor', vendorSchema);
