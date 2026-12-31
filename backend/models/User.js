import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  phone: { type: String, trim: true, default: '' },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['admin', 'instructor', 'student', 'parent'], required: true, index: true },
  avatarUrl: { type: String, default: '' },
  accountStatus: { type: String, enum: ['active', 'inactive', 'suspended'], default: 'active', index: true },
  mustChangePassword: { type: Boolean, default: false },
  refreshTokenHash: { type: String, select: false, default: null },
  resetPasswordTokenHash: { type: String, select: false, default: null },
  resetPasswordExpiresAt: { type: Date, select: false, default: null },
  notificationPreferences: {
    inApp: { type: Boolean, default: true }, email: { type: Boolean, default: true },
    whatsapp: { type: Boolean, default: false }, sms: { type: Boolean, default: false },
  },
  lastLogin: { type: Date, default: null },
}, { timestamps: true });

userSchema.methods.comparePassword = async function comparePassword(plainPassword) { return bcrypt.compare(plainPassword, this.passwordHash); };
userSchema.statics.hashPassword = async function hashPassword(plainPassword) { return bcrypt.hash(plainPassword, 10); };
userSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.passwordHash; delete ret.refreshTokenHash;
    delete ret.resetPasswordTokenHash; delete ret.resetPasswordExpiresAt;
    return ret;
  },
});
export const User = mongoose.model('User', userSchema);
