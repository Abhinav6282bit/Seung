import mongoose from 'mongoose';

const cornerSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', default: null },
  name: { type: String, trim: true, default: 'TBD' },
  serialNumber: { type: Number, default: null },
  score: { type: Number, default: 0, min: 0 },
  gamJeom: { type: Number, default: 0, min: 0 },
}, { _id: false });

const matchSchema = new mongoose.Schema({
  round: { type: Number, default: 1 },
  roundLabel: { type: String, default: 'Round 1' },
  matchNumber: { type: Number, required: true },
  redCorner: { type: cornerSchema, default: () => ({}) },
  blueCorner: { type: cornerSchema, default: () => ({}) },
  winnerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', default: null },
  winnerCorner: { type: String, enum: ['red', 'blue', 'draw', null], default: null },
  status: { type: String, enum: ['scheduled', 'completed', 'bye'], default: 'scheduled' },
  notes: { type: String, trim: true, default: '' },
}, { _id: true });

const sparringFixtureSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  sessionDate: { type: Date, default: Date.now, index: true },
  weightCategory: { type: String, required: true, trim: true },
  method: { type: String, enum: ['knockout', 'round_robin', 'manual'], default: 'knockout' },
  participantIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }],
  matches: { type: [matchSchema], default: [] },
  status: { type: String, enum: ['active', 'completed'], default: 'active' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

export const SparringFixture = mongoose.model('SparringFixture', sparringFixtureSchema);
