import mongoose from 'mongoose';
const practiceProgressSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
  instructorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Instructor', default: null, index: true },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  practiceType: { type: String, enum: ['poomsae', 'sparring', 'general'], default: 'poomsae', index: true },
  category: { type: String, required: true, trim: true, index: true },
  skillName: { type: String, required: true, trim: true },
  performanceLevel: { type: String, enum: ['Beginner', 'Developing', 'Intermediate', 'Advanced', 'Proficient'], default: 'Intermediate' },
  score: { type: Number, default: 3, min: 0, max: 10 },
  accuracyScore: { type: Number, default: null, min: 0, max: 4 },
  presentationScore: { type: Number, default: null, min: 0, max: 6 },
  weightCategory: { type: String, trim: true, default: '' },
  remarks: { type: String, trim: true, default: '' },
  improvementAreas: { type: String, trim: true, default: '' },
  recommendedPractice: { type: String, trim: true, default: '' },
  trainingDate: { type: Date, required: true, default: Date.now, index: true },
}, { timestamps: true });
export const PracticeProgress = mongoose.model('PracticeProgress', practiceProgressSchema);
