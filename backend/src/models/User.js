import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  phone: { type: String },
  password: { type: String, required: true },
  role: { type: String, enum: ['super_admin', 'client_admin', 'staff'], default: 'staff' },
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client' },
  storeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Store' },
  isActive: { type: Boolean, default: true },
  lastLogin: { type: Date },
}, { timestamps: true });

userSchema.index({ email: 1 });
userSchema.index({ clientId: 1 });

export default mongoose.model('User', userSchema);
