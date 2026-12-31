import mongoose from 'mongoose';

const drillItemSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  setsOrDuration: { type: String, trim: true, default: '' },
  notes: { type: String, trim: true, default: '' },
}, { _id: false });

const workoutPlanSchema = new mongoose.Schema({
  planDate: { type: Date, required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  focusArea: {
    type: String,
    trim: true,
    default: 'General',
    enum: ['General', 'Warm-up', 'Kicks', 'Poomsae', 'Sparring', 'Conditioning', 'Flexibility', 'Self-Defence'],
  },
  durationMinutes: { type: Number, min: 5, max: 300, default: 60 },
  exercises: { type: [drillItemSchema], default: [] },
  description: { type: String, trim: true, default: '' },
  status: { type: String, enum: ['active', 'completed'], default: 'active', index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

workoutPlanSchema.index({ planDate: -1, createdAt: -1 });

export const WorkoutPlan = mongoose.model('WorkoutPlan', workoutPlanSchema);
