import mongoose from 'mongoose';
const certificateSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
  certificateNumber: { type: String, required: true, unique: true, trim: true, index: true },
  certificateTitle: { type: String, required: true, trim: true },
  certificateType: { type: String, enum: ['belt_examination', 'participation', 'achievement', 'training_completion', 'special_recognition'], default: 'achievement' },
  issueDate: { type: Date, required: true, default: Date.now },
  issuingAuthority: { type: String, trim: true, default: 'SEUNG Taekwondo Academy' },
  fileUrl: { type: String, default: '' }, publicId: { type: String, default: '' },
  remarks: { type: String, trim: true, default: '' },
  issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  verified: { type: Boolean, default: true },
  status: { type: String, enum: ['active', 'revoked'], default: 'active' },
}, { timestamps: true });
export const Certificate = mongoose.model('Certificate', certificateSchema);
