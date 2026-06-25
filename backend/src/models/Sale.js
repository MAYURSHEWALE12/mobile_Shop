import mongoose from 'mongoose';

const saleSchema = new mongoose.Schema({
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
  storeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Store' },
  invoiceNumber: { type: String, required: true },

  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer' },
  customerName: { type: String },
  customerPhone: { type: String },
  items: [{
    inventoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Inventory' },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    imei: { type: String },
    brand: String,
    model: String,
    storage: String,
    ram: String,
    color: String,
    quantity: { type: Number, default: 1 },
    sellingPrice: { type: Number, required: true },
    purchasePrice: { type: Number },
    warrantyMonths: { type: Number, default: 12 },
  }],
  subtotal: { type: Number, required: true },
  gstAmount: { type: Number, default: 0 },
  gstPercentage: { type: Number, default: 0 },
  discount: { type: Number, default: 0 },
  totalAmount: { type: Number, required: true },
  paymentMethod: { type: String, enum: ['cash', 'upi', 'card', 'bank_transfer', 'mixed'], default: 'cash' },
  paymentStatus: { type: String, enum: ['paid', 'partial', 'due'], default: 'paid' },
  paidAmount: { type: Number },
  dueAmount: { type: Number, default: 0 },
  status: { type: String, enum: ['completed', 'cancelled', 'returned'], default: 'completed' },
  notes: { type: String },
  receiptSent: { type: Boolean, default: false },
}, { timestamps: true });

saleSchema.index({ clientId: 1, createdAt: -1 });
saleSchema.index({ clientId: 1, invoiceNumber: 1 }, { unique: true });
saleSchema.index({ customerId: 1 });

export default mongoose.model('Sale', saleSchema);

