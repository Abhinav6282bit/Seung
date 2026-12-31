import mongoose from 'mongoose';
const correctionEntrySchema = new mongoose.Schema({
  previousStatus: { type: String, required: true }, newStatus: { type: String, required: true },
  reason: { type: String, trim: true, default: '' },
  correctedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  correctedAt: { type: Date, default: Date.now },
}, { _id: false });

const attendanceSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
  batchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', default: null, index: true },
  sessionDate: { type: Date, required: true, index: true },
  status: { type: String, enum: ['present', 'absent', 'leave', 'late'], required: true },
  markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  remarks: { type: String, trim: true, default: '' },
  correctionHistory: { type: [correctionEntrySchema], default: [] },
}, { timestamps: true });
attendanceSchema.index({ studentId: 1, batchId: 1, sessionDate: 1 }, { unique: true });
export const Attendance = mongoose.model('Attendance', attendanceSchema);
