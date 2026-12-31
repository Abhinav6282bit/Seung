import mongoose from 'mongoose';
const examResultSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  currentBeltId: { type: mongoose.Schema.Types.ObjectId, ref: 'BeltLevel', default: null },
  targetBeltId: { type: mongoose.Schema.Types.ObjectId, ref: 'BeltLevel', default: null },
  instructorRecommended: { type: Boolean, default: false },
  recommendedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  result: { type: String, enum: ['pending', 'passed', 'failed', 'absent'], default: 'pending' },
  examinerRemarks: { type: String, trim: true, default: '' },
  promotionConfirmed: { type: Boolean, default: false },
  promotionConfirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  promotionConfirmedAt: { type: Date, default: null },
}, { _id: false });

const beltExaminationSchema = new mongoose.Schema({
  examinationName: { type: String, required: true, trim: true },
  examinationDate: { type: Date, required: true, index: true },
  location: { type: String, trim: true, default: 'SEUNG Taekwondo Academy, Chullimanoor' },
  requirements: { type: [String], default: [] },
  studentIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }],
  results: { type: [examResultSchema], default: [] },
  examiner: { type: String, trim: true, default: '' },
  remarks: { type: String, trim: true, default: '' },
  status: { type: String, enum: ['scheduled', 'completed', 'cancelled'], default: 'scheduled', index: true },
}, { timestamps: true });
export const BeltExamination = mongoose.model('BeltExamination', beltExaminationSchema);
