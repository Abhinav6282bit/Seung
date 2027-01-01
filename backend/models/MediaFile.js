import mongoose from 'mongoose';

const mediaFileSchema = new mongoose.Schema({
  contentType: { type: String, required: true, trim: true },
  data: { type: Buffer, required: true },
  subfolder: { type: String, trim: true, default: 'misc' },
  bytes: { type: Number, default: 0 },
}, { timestamps: true });

export const MediaFile = mongoose.model('MediaFile', mediaFileSchema);
