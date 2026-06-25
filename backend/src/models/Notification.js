import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client' },
  type: { type: String, enum: ['sms', 'whatsapp', 'email', 'system'], required: true },
  recipient: { type: String },
  subject: { type: String },
  message: { type: String, required: true },
  relatedTo: { type: String, enum: ['sale', 'purchase', 'warranty', 'payment', 'stock', 'general'] },
  relatedId: { type: mongoose.Schema.Types.ObjectId },
  status: { type: String, enum: ['sent', 'failed', 'pending'], default: 'pending' },
  sentAt: { type: Date },
  errorMessage: { type: String },
}, { timestamps: true });

notificationSchema.index({ clientId: 1, createdAt: -1 });

export default mongoose.model('Notification', notificationSchema);
