import mongoose from 'mongoose';
const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true }, message: { type: String, required: true, trim: true },
  notificationType: { type: String, enum: ['fee_reminder', 'payment_confirmed', 'announcement', 'attendance', 'belt_exam', 'competition', 'certificate', 'general'], default: 'general' },
  relatedId: { type: String, default: null },
  isRead: { type: Boolean, default: false, index: true }, readAt: { type: Date, default: null },
}, { timestamps: true });
// Automatically erase notifications after 7 days (1 week)
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 7 * 24 * 60 * 60 });
export const Notification = mongoose.model('Notification', notificationSchema);
