import mongoose from 'mongoose';
const beltLevelSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, unique: true },
  order: { type: Number, required: true, unique: true, index: true },
  colour: { type: String, required: true, trim: true, default: '#F8FAFC' },
  stripe: { type: String, trim: true, default: null },
  requirements: { type: String, trim: true, default: '' },
  promotionCriteria: { type: String, trim: true, default: '' },
  minClassesRequired: { type: Number, min: 0, default: 0 },
  status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
}, { timestamps: true });
export const BeltLevel = mongoose.model('BeltLevel', beltLevelSchema);
