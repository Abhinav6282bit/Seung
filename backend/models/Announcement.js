import mongoose from 'mongoose';
const announcementSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 180 },
  message: { type: String, required: true, trim: true },
  category: { type: String, enum: ['holiday', 'cancellation', 'schedule_change', 'examination', 'competition', 'fee_reminder', 'general'], default: 'general' },
  targetAudience: { type: [String], enum: ['all', 'admin', 'instructor', 'student', 'parent'], default: ['all'] },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  publishedAt: { type: Date, default: Date.now, index: true }, expiresAt: { type: Date, default: null },
  status: { type: String, enum: ['published', 'draft', 'archived'], default: 'published', index: true },
}, { timestamps: true });
export const Announcement = mongoose.model('Announcement', announcementSchema);
