import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  brandId: { type: mongoose.Schema.Types.ObjectId, ref: 'Brand', required: true },
  model: { type: String, required: true },
  category: { type: String, enum: ['smartphone', 'feature_phone', 'accessory', 'tablet'], required: true },
  variants: [{
    storage: String,
    ram: String,
    color: String,
    purchasePrice: Number,
    sellingPrice: Number,
  }],
  specifications: { type: Map, of: String },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

productSchema.index({ brandId: 1, model: 1 });
productSchema.index({ category: 1 });

export default mongoose.model('Product', productSchema);
