import mongoose from 'mongoose';
const batchSchema = new mongoose.Schema({
  batchName: { type: String, required: true, trim: true, unique: true },
  programType: { type: String, trim: true, default: 'General Taekwondo' },
  description: { type: String, trim: true, default: '' },
  trainingDays: { type: [String], enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], default: [] },
  startTime: { type: String, required: true, trim: true }, endTime: { type: String, required: true, trim: true },
  instructorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Instructor', default: null, index: true },
  studentIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }],
  capacity: { type: Number, min: 1, default: 25 },
  roomOrMat: { type: String, trim: true, default: 'Main Dojang' },
  status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
}, { timestamps: true });
export const Batch = mongoose.model('Batch', batchSchema);
