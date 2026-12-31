import mongoose from 'mongoose';

const competitionResultSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  category: { type: String, trim: true, default: '' },
  ageGroup: { type: String, trim: true, default: '' },
  weightCategory: { type: String, trim: true, default: '' },
  positionAchieved: { type: String, trim: true, default: '' },
  medalType: { type: String, enum: ['none', 'gold', 'silver', 'bronze', 'other'], default: 'none' },
  remarks: { type: String, trim: true, default: '' },
}, { _id: false });

const registrationSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  category: { type: String, trim: true, default: 'Sparring' },
  ageGroup: { type: String, trim: true, default: '' },
  weightKg: { type: Number, min: 0, default: null },
  weightCategory: { type: String, trim: true, default: '' },
  notes: { type: String, trim: true, default: '' },
  submittedFormUrl: { type: String, default: '' },
  submittedFormName: { type: String, default: '' },
  status: { type: String, enum: ['submitted', 'approved', 'rejected'], default: 'submitted' },
  submittedAt: { type: Date, default: Date.now },
}, { _id: true });

const competitionSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  location: { type: String, trim: true, default: 'Venue TBD' },
  date: { type: Date, required: true, index: true },
  registrationDeadline: { type: Date, default: null },
  categories: { type: [String], default: ['Sparring', 'Poomsae'] },
  ageGroup: { type: String, trim: true, default: '' },
  weightCategory: { type: String, trim: true, default: '' },
  description: { type: String, trim: true, default: '' },
  formTemplateUrl: { type: String, default: '' },
  formTemplateName: { type: String, default: '' },
  coachId: { type: mongoose.Schema.Types.ObjectId, ref: 'Instructor', default: null },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  participantIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }],
  registrations: { type: [registrationSchema], default: [] },
  results: { type: [competitionResultSchema], default: [] },
  photos: { type: [String], default: [] },
  status: { type: String, enum: ['upcoming', 'ongoing', 'completed', 'cancelled'], default: 'upcoming', index: true },
}, { timestamps: true });

export const Competition = mongoose.model('Competition', competitionSchema);
