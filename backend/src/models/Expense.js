import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema({
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
  storeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Store' },
  category: { type: String, enum: ['stock_purchase', 'rent', 'salaries', 'utilities', 'misc'], required: true },
  amount: { type: Number, required: true },
  description: { type: String },
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor' },
  paymentMethod: { type: String, enum: ['cash', 'upi', 'card', 'bank_transfer'], default: 'cash' },
  expenseDate: { type: Date, default: Date.now },
  receiptImage: { type: String },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

expenseSchema.index({ clientId: 1, expenseDate: -1 });
expenseSchema.index({ clientId: 1, category: 1 });

export default mongoose.model('Expense', expenseSchema);
