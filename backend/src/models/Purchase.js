import mongoose from 'mongoose';

const purchaseSchema = new mongoose.Schema({
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
  storeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Store' },
  poNumber: { type: String, required: true },

  invoiceNumber: { type: String },
  items: [{
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    imei: { type: String },
    brand: String,
    model: String,
    storage: String,
    ram: String,
    color: String,
    quantity: { type: Number, default: 1 },
    purchasePrice: { type: Number, required: true },
    sellingPrice: { type: Number },
  }],
  totalAmount: { type: Number, required: true },
  paidAmount: { type: Number, default: 0 },
  dueAmount: { type: Number, default: 0 },
  paymentStatus: { type: String, enum: ['paid', 'partial', 'unpaid'], default: 'unpaid' },
  status: { type: String, enum: ['pending', 'received', 'cancelled'], default: 'pending' },
  receivedDate: { type: Date },
  notes: { type: String },
}, { timestamps: true });

purchaseSchema.index({ clientId: 1, vendorId: 1 });
purchaseSchema.index({ clientId: 1, poNumber: 1 }, { unique: true });

export default mongoose.model('Purchase', purchaseSchema);

