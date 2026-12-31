import mongoose from 'mongoose';

const instructorSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
  position: {
    type: String,
    trim: true,
    default: 'Instructor',
  },
  currentBeltId: { type: mongoose.Schema.Types.ObjectId, ref: 'BeltLevel', default: null },
  danLevel: { type: String, trim: true, default: '' },
  dateOfBirth: { type: Date, default: null },
  gender: { type: String, enum: ['male', 'female', 'other', 'prefer_not_to_say'], default: 'prefer_not_to_say' },
  aadhaarNumber: { type: String, trim: true, default: '' },
  bloodGroup: { type: String, trim: true, default: '' },
  nationality: { type: String, trim: true, default: 'Indian' },
  whatsappNumber: { type: String, trim: true, default: '' },
  heightCm: { type: Number, min: 0, default: null },
  weightKg: { type: Number, min: 0, default: null },
  medicalConditions: { type: String, trim: true, default: '' },
  address: { type: String, trim: true, default: '' },
  city: { type: String, trim: true, default: '' },
  state: { type: String, trim: true, default: 'Kerala' },
  pinCode: { type: String, trim: true, default: '' },
  taekwondoUid: { type: String, trim: true, default: '' },
  joiningDate: { type: Date, default: Date.now },
  qualifications: { type: String, trim: true, default: '' },
  experience: { type: String, trim: true, default: '' },
  specialization: { type: String, trim: true, default: '' },
  bio: { type: String, trim: true, default: '' },
  photoUrl: { type: String, default: '' },
  assignedBatchIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Batch' }],
  publicVisible: { type: Boolean, default: true },
  status: { type: String, enum: ['active', 'inactive', 'blocked'], default: 'active', index: true },
}, { timestamps: true });

export const Instructor = mongoose.model('Instructor', instructorSchema);
