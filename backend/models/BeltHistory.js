import mongoose from 'mongoose';
const beltHistorySchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
  previousBelt: { type: mongoose.Schema.Types.ObjectId, ref: 'BeltLevel', default: null },
  newBelt: { type: mongoose.Schema.Types.ObjectId, ref: 'BeltLevel', required: true },
  promotionDate: { type: Date, required: true, default: Date.now },
  examinationId: { type: mongoose.Schema.Types.ObjectId, ref: 'BeltExamination', default: null },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  remarks: { type: String, trim: true, default: '' },
}, { timestamps: true });
export const BeltHistory = mongoose.model('BeltHistory', beltHistorySchema);
