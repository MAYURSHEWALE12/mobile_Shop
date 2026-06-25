import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema({
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
  relatedTo: { type: String, enum: ['sale', 'purchase', 'expense', 'vendor_payment'] },
  relatedId: { type: mongoose.Schema.Types.ObjectId },
  amount: { type: Number, required: true },
  method: { type: String, enum: ['cash', 'upi', 'card', 'bank_transfer', 'mixed'], default: 'cash' },
  type: { type: String, enum: ['incoming', 'outgoing'], required: true },
  category: { type: String },
  reference: { type: String },
  notes: { type: String },
  paymentDate: { type: Date, default: Date.now },
  receivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

paymentSchema.index({ clientId: 1, paymentDate: -1 });
paymentSchema.index({ relatedId: 1 });

export default mongoose.model('Payment', paymentSchema);
