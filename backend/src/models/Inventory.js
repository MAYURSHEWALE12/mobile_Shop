import mongoose from 'mongoose';

const inventorySchema = new mongoose.Schema({
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
  storeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Store' },
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  brandId: { type: mongoose.Schema.Types.ObjectId, ref: 'Brand' },
  imei: { type: String },

  qrCode: { type: String },
  barcode: { type: String },
  storage: { type: String },
  ram: { type: String },
  color: { type: String },
  purchasePrice: { type: Number, required: true },
  sellingPrice: { type: Number, required: true },
  status: { type: String, enum: ['available', 'sold', 'reserved', 'damaged', 'returned'], default: 'available' },
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor' },
  purchaseDate: { type: Date },
  soldDate: { type: Date },
  soldPrice: { type: Number },
  warrantyMonths: { type: Number, default: 12 },
  notes: { type: String },
}, { timestamps: true });

inventorySchema.index({ clientId: 1, status: 1 });
inventorySchema.index({ imei: 1 });
inventorySchema.index({ barcode: 1 });
inventorySchema.index({ productId: 1 });
inventorySchema.index({ brandId: 1 });

export default mongoose.model('Inventory', inventorySchema);
