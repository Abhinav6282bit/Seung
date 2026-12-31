import mongoose from 'mongoose';
const medalSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
  competitionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Competition', default: null, index: true },
  medalType: { type: String, enum: ['gold', 'silver', 'bronze', 'other'], required: true, index: true },
  category: { type: String, trim: true, default: '' },
  awardDate: { type: Date, required: true, default: Date.now },
  eventDetails: { type: String, trim: true, default: '' }, proofUrl: { type: String, default: '' },
  remarks: { type: String, trim: true, default: '' },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
}, { timestamps: true });
export const Medal = mongoose.model('Medal', medalSchema);
