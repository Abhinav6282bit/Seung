import mongoose from 'mongoose';
const parentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
  linkedStudentIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student', index: true }],
  relationshipDetails: { relationship: { type: String, trim: true, default: 'Parent' }, alternatePhone: { type: String, trim: true, default: '' }, address: { type: String, trim: true, default: '' } },
}, { timestamps: true });
export const Parent = mongoose.model('Parent', parentSchema);
