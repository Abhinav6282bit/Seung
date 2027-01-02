import mongoose from 'mongoose';
import { DEFAULT_PROGRAMS, DEFAULT_REMINDER_TEMPLATES } from '../utils/constants.js';

const programSchema = new mongoose.Schema({ slug: { type: String, required: true, trim: true }, title: { type: String, required: true, trim: true }, description: { type: String, trim: true, default: '' }, ageGroup: { type: String, trim: true, default: '' }, active: { type: Boolean, default: true } }, { _id: false });
const galleryItemSchema = new mongoose.Schema({ title: { type: String, trim: true, default: '' }, category: { type: String, enum: ['training', 'competitions', 'events', 'belt_examinations', 'academy'], default: 'training' }, imageUrl: { type: String, required: true }, caption: { type: String, trim: true, default: '' }, uploadedAt: { type: Date, default: Date.now } }, { _id: true });

const academySettingsSchema = new mongoose.Schema({
  singletonKey: { type: String, default: 'default', unique: true },
  academyName: { type: String, default: 'SEUNG TAEKWONDO ACADEMY', trim: true },
  location: { type: String, default: 'Chullimanoor, Nedumangad, Trivandrum, Kerala, India', trim: true },
  logoUrl: { type: String, default: '' },
  about: {
    intro: { type: String, default: 'SEUNG Taekwondo Academy serves students in Chullimanoor, Nedumangad, Trivandrum, Kerala. Edit this section in Admin Settings with verified academy information.' },
    mission: { type: String, default: 'To cultivate discipline, respect, physical fitness, and steady technical progress in every student.' },
    vision: { type: String, default: 'To build confident, respectful martial artists through structured training and consistent mentorship.' },
    philosophy: { type: String, default: 'Traditional Taekwondo values integrated with modern, safe, progressive coaching methods.' },
    values: { type: [String], default: ['Discipline', 'Strength', 'Respect', 'Confidence', 'Excellence'] },
  },
  programs: { type: [programSchema], default: () => DEFAULT_PROGRAMS },
  gallery: { type: [galleryItemSchema], default: [] },
  contactDetails: { phone: { type: String, default: '' }, email: { type: String, default: '' }, whatsapp: { type: String, default: '' }, googleMapsLink: { type: String, default: '' }, addressLine: { type: String, default: 'Chullimanoor, Nedumangad, Trivandrum, Kerala, India' }, officeHours: { type: String, default: '' } },
  feeSettings: { currency: { type: String, default: 'INR' }, defaultMonthlyFee: { type: Number, min: 0, default: 1000 }, defaultDueDay: { type: Number, min: 1, max: 28, default: 5 }, reminderDaysBefore: { type: Number, min: 0, max: 15, default: 3 }, overdueReminderIntervalDays: { type: Number, min: 1, max: 30, default: 5 }, upiId: { type: String, default: '' }, upiPayeeName: { type: String, default: 'SEUNG Taekwondo Academy' } },
  beltSettings: { allowLateAttendance: { type: Boolean, default: true }, requireExamConfirmation: { type: Boolean, default: true } },
  notificationSettings: { enableInApp: { type: Boolean, default: true }, enableEmail: { type: Boolean, default: false }, enableWhatsApp: { type: Boolean, default: false }, enableSms: { type: Boolean, default: false }, notifyStudentsOnFees: { type: Boolean, default: true }, notifyParentsOnFees: { type: Boolean, default: true } },
  reminderTemplates: { upcoming: { type: String, default: DEFAULT_REMINDER_TEMPLATES.upcoming }, due: { type: String, default: DEFAULT_REMINDER_TEMPLATES.due }, overdue: { type: String, default: DEFAULT_REMINDER_TEMPLATES.overdue }, confirmation: { type: String, default: DEFAULT_REMINDER_TEMPLATES.confirmation } },
  pushConfig: {
    publicKey: { type: String, default: '' },
    privateKey: { type: String, default: '', select: false },
  },
}, { timestamps: true });
export const AcademySettings = mongoose.model('AcademySettings', academySettingsSchema);
