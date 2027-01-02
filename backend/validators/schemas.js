import { z } from 'zod';
export const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });
export const forgotPasswordSchema = z.object({ email: z.string().email() });
export const resetPasswordSchema = z.object({ token: z.string().min(10), newPassword: z.string().min(8) });
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(8) });
export const changeEmailSchema = z.object({ currentPassword: z.string().min(1), newEmail: z.string().email('Enter a valid email address') });
const aadhaarField = z.string().optional().default('').refine((val) => {
  const digits = val.replace(/[\s-]/g, '');
  return digits === '' || /^\d{12}$/.test(digits);
}, 'Aadhaar number must be exactly 12 digits');

export const createStudentSchema = z.object({
  fullName: z.string().min(2).max(120), email: z.string().email(), password: z.string().min(8).optional(),
  phone: z.string().optional().default(''), whatsappNumber: z.string().optional().default(''), dateOfBirth: z.string().optional().nullable(),
  gender: z.enum(['male', 'female', 'other', 'prefer_not_to_say']).optional().default('prefer_not_to_say'),
  aadhaarNumber: aadhaarField,
  bloodGroup: z.string().optional().default(''),
  nationality: z.string().optional().default('Indian'),
  heightCm: z.union([z.coerce.number().min(0), z.literal(''), z.null()]).optional().nullable(),
  weightKg: z.union([z.coerce.number().min(0), z.literal(''), z.null()]).optional().nullable(),
  dobokSize: z.string().optional().default(''),
  medicalConditions: z.string().optional().default(''),
  schoolOrOccupation: z.string().optional().default(''),
  address: z.string().optional().default(''),
  city: z.string().optional().default(''),
  state: z.string().optional().default('Kerala'),
  pinCode: z.string().optional().default(''),
  guardianName: z.string().optional().default(''),
  guardianPhone: z.string().optional().default(''), guardianEmail: z.string().email().optional().or(z.literal('')).default(''),
  guardianRelationship: z.string().optional().default('Parent'), createParentAccount: z.boolean().optional().default(false),
  parentPassword: z.string().min(8).optional(), emergencyName: z.string().optional().default(''),
  emergencyPhone: z.string().optional().default(''), emergencyRelationship: z.string().optional().default(''),
  joiningDate: z.string().optional(), currentBeltId: z.string().optional().nullable(), batchId: z.string().optional().nullable(),
  instructorId: z.string().optional().nullable(), monthlyFee: z.coerce.number().min(0).optional().nullable(),
  profilePhotoUrl: z.string().optional().default(''), notes: z.string().optional().default(''),
});
export const createInstructorSchema = z.object({
  name: z.string().min(2), email: z.string().email(), phone: z.string().optional().default(''), whatsappNumber: z.string().optional().default(''), password: z.string().min(8).optional(),
  position: z.string().optional().default('Instructor'),
  currentBeltId: z.string().optional().nullable(),
  danLevel: z.string().optional().default(''),
  dateOfBirth: z.string().optional().nullable(),
  gender: z.enum(['male', 'female', 'other', 'prefer_not_to_say']).optional().default('prefer_not_to_say'),
  aadhaarNumber: aadhaarField,
  bloodGroup: z.string().optional().default(''),
  nationality: z.string().optional().default('Indian'),
  heightCm: z.union([z.coerce.number().min(0), z.literal(''), z.null()]).optional().nullable(),
  weightKg: z.union([z.coerce.number().min(0), z.literal(''), z.null()]).optional().nullable(),
  medicalConditions: z.string().optional().default(''),
  address: z.string().optional().default(''),
  city: z.string().optional().default(''),
  state: z.string().optional().default('Kerala'),
  pinCode: z.string().optional().default(''),
  taekwondoUid: z.string().optional().default(''),
  joiningDate: z.string().optional().nullable(),
  qualifications: z.string().optional().default(''), experience: z.string().optional().default(''), specialization: z.string().optional().default(''),
  bio: z.string().optional().default(''), photoUrl: z.string().optional().default(''),
  publicVisible: z.boolean().optional().default(true), assignedBatchIds: z.array(z.string()).optional().default([]),
});
export const batchSchema = z.object({
  batchName: z.string().min(2), programType: z.string().optional().default('General Taekwondo'), description: z.string().optional().default(''),
  trainingDays: z.array(z.enum(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'])).min(1),
  startTime: z.string().regex(/^\d{2}:\d{2}$/), endTime: z.string().regex(/^\d{2}:\d{2}$/),
  instructorId: z.string().optional().nullable(), capacity: z.coerce.number().int().min(1).max(200).optional().default(25),
  roomOrMat: z.string().optional().default('Main Dojang'), status: z.enum(['active', 'inactive']).optional().default('active'),
});
export const markAttendanceSchema = z.object({
  batchId: z.string().optional().nullable(), sessionDate: z.string().min(1),
  records: z.array(z.object({ studentId: z.string().min(1), status: z.enum(['present', 'absent', 'leave', 'late']), remarks: z.string().optional().default('') })).min(1),
});
export const beltLevelSchema = z.object({
  name: z.string().min(2), order: z.coerce.number().int().min(1), colour: z.string().min(4),
  stripe: z.string().optional().nullable(), requirements: z.string().optional().default(''),
  promotionCriteria: z.string().optional().default(''), minClassesRequired: z.coerce.number().int().min(0).optional().default(0),
  status: z.enum(['active', 'inactive']).optional().default('active'),
});
export const practiceProgressSchema = z.object({
  studentId: z.string().min(1),
  practiceType: z.enum(['poomsae', 'sparring', 'general']).optional().default('poomsae'),
  category: z.string().min(1), skillName: z.string().min(1),
  performanceLevel: z.enum(['Beginner', 'Developing', 'Intermediate', 'Advanced', 'Proficient']).optional().default('Intermediate'),
  score: z.coerce.number().min(0).max(10),
  accuracyScore: z.coerce.number().min(0).max(4).optional().nullable(),
  presentationScore: z.coerce.number().min(0).max(6).optional().nullable(),
  weightCategory: z.string().optional().default(''),
  remarks: z.string().optional().default(''),
  improvementAreas: z.string().optional().default(''), recommendedPractice: z.string().optional().default(''), trainingDate: z.string().optional(),
});
export const createFeeSchema = z.object({
  studentId: z.string().optional(), batchId: z.string().optional(), generateForAllActive: z.boolean().optional().default(false),
  feeMonth: z.string().regex(/^\d{4}-\d{2}$/), amount: z.coerce.number().min(0).optional(), discount: z.coerce.number().min(0).optional().default(0),
  discountReason: z.string().optional().default(''), dueDate: z.string().min(1), notes: z.string().optional().default(''),
});
export const recordPaymentSchema = z.object({
  feeRecordId: z.string().min(1), amount: z.coerce.number().positive(), paymentMethod: z.enum(['cash', 'upi']),
  transactionReference: z.string().optional().default(''), upiVpa: z.string().optional().default(''), paymentDate: z.string().optional(), remarks: z.string().optional().default(''),
});
export const sendReminderSchema = z.object({
  feeRecordId: z.string().optional(), feeRecordIds: z.array(z.string()).optional(),
  studentId: z.string().optional(), studentIds: z.array(z.string()).optional(),
  feeMonth: z.string().regex(/^\d{4}-\d{2}$/).optional(),
  channels: z.array(z.enum(['in_app', 'email', 'whatsapp', 'sms'])).min(1).default(['in_app']),
  reminderType: z.enum(['upcoming', 'due', 'overdue', 'manual']).optional().default('manual'), customMessage: z.string().optional().nullable(),
});
export const announcementSchema = z.object({
  title: z.string().min(2).max(180), message: z.string().min(2),
  category: z.enum(['holiday', 'cancellation', 'schedule_change', 'examination', 'competition', 'fee_reminder', 'general']).optional().default('general'),
  targetAudience: z.array(z.enum(['all', 'admin', 'instructor', 'student', 'parent'])).min(1).default(['all']),
  status: z.enum(['published', 'draft', 'archived']).optional().default('published'), expiresAt: z.string().optional().nullable(),
});
