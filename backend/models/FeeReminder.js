import mongoose from 'mongoose';
const feeReminderSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
  feeRecordId: { type: mongoose.Schema.Types.ObjectId, ref: 'FeeRecord', required: true, index: true },
  recipientUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  recipient: { type: String, required: true, trim: true },
  channel: { type: String, enum: ['in_app', 'email', 'whatsapp', 'sms'], required: true, index: true },
  reminderType: { type: String, enum: ['upcoming', 'due', 'overdue', 'manual', 'confirmation'], default: 'manual' },
  message: { type: String, required: true },
  scheduledAt: { type: Date, default: Date.now, index: true },
  sentAt: { type: Date, default: null },
  deliveryStatus: { type: String, enum: ['queued', 'sent', 'failed', 'not_configured', 'cancelled'], default: 'queued', index: true },
  providerResponse: { type: String, default: '' },
  cancelledReason: { type: String, default: '' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
}, { timestamps: true });
export const FeeReminder = mongoose.model('FeeReminder', feeReminderSchema);
