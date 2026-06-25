import mongoose from 'mongoose';

const storeSchema = new mongoose.Schema({
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
  name: { type: String, required: true },
  address: { type: String },
  phone: { type: String },
  email: { type: String },
  gstNumber: { type: String },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

storeSchema.index({ clientId: 1 });

export default mongoose.model('Store', storeSchema);
