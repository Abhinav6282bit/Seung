import mongoose from 'mongoose';

const participantEntrySchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  category: { type: String, trim: true, default: '' },
  award: {
    type: String,
    enum: ['Participant', 'Gold', 'Silver', 'Bronze', 'Winner', 'Runner-up', 'Best Fighter'],
    default: 'Participant',
  },
  remarks: { type: String, trim: true, default: '' },
}, { _id: false });

const championshipSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  eventDate: { type: Date, required: true, index: true },
  location: { type: String, trim: true, default: '' },
  level: {
    type: String,
    enum: ['Club', 'District', 'State', 'National', 'International', 'Other'],
    default: 'District',
  },
  notes: { type: String, trim: true, default: '' },
  participants: { type: [participantEntrySchema], default: [] },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

championshipSchema.index({ eventDate: -1, createdAt: -1 });

export const Championship = mongoose.model('Championship', championshipSchema);
