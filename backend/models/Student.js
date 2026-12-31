import mongoose from 'mongoose';

const studentSchema = new mongoose.Schema({
  serialNumber: { type: Number, unique: true, sparse: true, index: true },
  studentId: { type: String, required: true, unique: true, trim: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
  personalDetails: {
    fullName: { type: String, required: true, trim: true, index: true },
    profilePhotoUrl: { type: String, default: '' },
    dateOfBirth: { type: Date, default: null },
    gender: { type: String, enum: ['male', 'female', 'other', 'prefer_not_to_say'], default: 'prefer_not_to_say' },
    aadhaarNumber: { type: String, trim: true, default: '' },
    bloodGroup: { type: String, trim: true, default: '' },
    nationality: { type: String, trim: true, default: 'Indian' },
    heightCm: { type: Number, min: 0, default: null },
    weightKg: { type: Number, min: 0, default: null },
    dobokSize: { type: String, trim: true, default: '' },
    medicalConditions: { type: String, trim: true, default: '' },
    schoolOrOccupation: { type: String, trim: true, default: '' },
    contactNumber: { type: String, trim: true, default: '' },
    whatsappNumber: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, lowercase: true, default: '' },
    address: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
    state: { type: String, trim: true, default: 'Kerala' },
    pinCode: { type: String, trim: true, default: '' },
  },
  guardianDetails: {
    name: { type: String, trim: true, default: '' }, contactNumber: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, lowercase: true, default: '' }, relationship: { type: String, trim: true, default: 'Parent' },
  },
  emergencyContact: { name: { type: String, trim: true, default: '' }, phone: { type: String, trim: true, default: '' }, relationship: { type: String, trim: true, default: '' } },
  joiningDate: { type: Date, default: Date.now },
  currentBeltId: { type: mongoose.Schema.Types.ObjectId, ref: 'BeltLevel', default: null, index: true },
  batchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', default: null, index: true },
  instructorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Instructor', default: null, index: true },
  monthlyFee: { type: Number, min: 0, default: null },
  status: { type: String, enum: ['active', 'inactive', 'blocked', 'suspended', 'graduated'], default: 'active', index: true },
  notes: { type: String, trim: true, default: '' },
}, { timestamps: true });

studentSchema.index({ 'personalDetails.fullName': 'text', studentId: 'text' });
export const Student = mongoose.model('Student', studentSchema);
