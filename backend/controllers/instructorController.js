import { User, Instructor, Batch, Student } from '../models/index.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiHelpers.js';
import { generateTempPassword } from '../utils/tokens.js';
import { ROLES } from '../utils/constants.js';
import { logAudit } from '../services/auditService.js';
import { uploadBufferToCloud } from '../services/uploadService.js';

export const createInstructor = asyncHandler(async (req, res) => {
  const data = req.body, email = data.email.toLowerCase().trim();
  if (await User.exists({ email })) throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
  const rawPassword = data.password || generateTempPassword();
  const user = await User.create({ name: data.name, email, phone: data.phone || '', passwordHash: await User.hashPassword(rawPassword), role: ROLES.INSTRUCTOR, mustChangePassword: !data.password });
  const instructor = await Instructor.create({
    userId: user._id,
    position: data.position || 'Instructor',
    currentBeltId: data.currentBeltId || null,
    danLevel: data.danLevel || '',
    dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
    gender: data.gender || 'prefer_not_to_say',
    aadhaarNumber: (data.aadhaarNumber || '').replace(/[\s-]/g, ''),
    bloodGroup: data.bloodGroup || '',
    nationality: data.nationality || 'Indian',
    whatsappNumber: data.whatsappNumber || '',
    heightCm: data.heightCm === '' || data.heightCm === undefined || data.heightCm === null ? null : Number(data.heightCm),
    weightKg: data.weightKg === '' || data.weightKg === undefined || data.weightKg === null ? null : Number(data.weightKg),
    medicalConditions: data.medicalConditions || '',
    address: data.address || '',
    city: data.city || '',
    state: data.state || 'Kerala',
    pinCode: data.pinCode || '',
    taekwondoUid: data.taekwondoUid || '',
    joiningDate: data.joiningDate ? new Date(data.joiningDate) : new Date(),
    qualifications: data.qualifications || '',
    experience: data.experience || '',
    specialization: data.specialization || '',
    bio: data.bio || '',
    photoUrl: data.photoUrl || '',
    publicVisible: data.publicVisible !== false,
    assignedBatchIds: data.assignedBatchIds || [],
  });
  if (data.assignedBatchIds?.length) await Batch.updateMany({ _id: { $in: data.assignedBatchIds } }, { $set: { instructorId: instructor._id } });
  await logAudit({ req, action: 'CREATE_INSTRUCTOR', entityType: 'Instructor', entityId: instructor._id, summary: `Created instructor ${data.name}` });
  const populated = await Instructor.findById(instructor._id)
    .populate('userId', 'name email phone accountStatus')
    .populate('currentBeltId', 'name colour stripe order')
    .populate('assignedBatchIds', 'batchName trainingDays startTime endTime');
  return sendSuccess(res, { instructor: populated, credentials: { email, temporaryPassword: data.password ? undefined : rawPassword } }, 'Instructor created.', 201);
});

export const listInstructors = asyncHandler(async (_req, res) => {
  const instructors = await Instructor.find()
    .populate('userId', 'name email phone accountStatus lastLogin')
    .populate('currentBeltId', 'name colour stripe order')
    .populate('assignedBatchIds', 'batchName trainingDays startTime endTime capacity status')
    .sort({ createdAt: -1 });
  return sendSuccess(res, instructors);
});

export const getInstructorById = asyncHandler(async (req, res) => {
  const instructor = await Instructor.findById(req.params.id)
    .populate('userId', 'name email phone accountStatus lastLogin')
    .populate('currentBeltId', 'name colour stripe order')
    .populate('assignedBatchIds', 'batchName trainingDays startTime endTime capacity status');
  if (!instructor) throw new AppError('Instructor not found.', 404, 'NOT_FOUND');
  return sendSuccess(res, instructor);
});

export const updateInstructor = asyncHandler(async (req, res) => {
  const instructor = await Instructor.findById(req.params.id);
  if (!instructor) throw new AppError('Instructor not found.', 404, 'NOT_FOUND');
  const body = req.body;
  const userUpdates = {};
  if (body.name !== undefined) userUpdates.name = String(body.name).trim();
  if (body.phone !== undefined) userUpdates.phone = String(body.phone).trim();
  if (body.email !== undefined) {
    const nextEmail = String(body.email).toLowerCase().trim();
    if (await User.exists({ email: nextEmail, _id: { $ne: instructor.userId } })) throw new AppError('Email already in use.', 409, 'EMAIL_EXISTS');
    userUpdates.email = nextEmail;
  }
  if (body.password && String(body.password).trim()) {
    if (String(body.password).trim().length < 8) throw new AppError('Password must be at least 8 characters.', 400, 'WEAK_PASSWORD');
    userUpdates.passwordHash = await User.hashPassword(String(body.password).trim());
    userUpdates.mustChangePassword = false;
    userUpdates.refreshTokenHash = null;
  }
  if (body.status && ['active', 'inactive', 'blocked'].includes(body.status)) {
    instructor.status = body.status;
    userUpdates.accountStatus = body.status === 'active' ? 'active' : body.status === 'blocked' ? 'suspended' : 'inactive';
    if (body.status !== 'active') userUpdates.refreshTokenHash = null;
  }
  if (Object.keys(userUpdates).length) await User.findByIdAndUpdate(instructor.userId, { $set: userUpdates });

  ['position', 'danLevel', 'gender', 'bloodGroup', 'nationality', 'whatsappNumber', 'medicalConditions', 'address', 'city', 'state', 'pinCode', 'taekwondoUid', 'qualifications', 'experience', 'specialization', 'bio', 'photoUrl'].forEach((f) => {
    if (body[f] !== undefined) instructor[f] = body[f];
  });
  if (body.aadhaarNumber !== undefined) {
    const clean = String(body.aadhaarNumber).replace(/[\s-]/g, '');
    if (clean && !/^\d{12}$/.test(clean)) throw new AppError('Aadhaar number must be exactly 12 digits.', 400, 'INVALID_AADHAAR');
    instructor.aadhaarNumber = clean;
  }
  if (body.heightCm !== undefined) instructor.heightCm = body.heightCm === '' || body.heightCm === null ? null : Number(body.heightCm);
  if (body.weightKg !== undefined) instructor.weightKg = body.weightKg === '' || body.weightKg === null ? null : Number(body.weightKg);
  if (body.currentBeltId !== undefined) instructor.currentBeltId = body.currentBeltId || null;
  if (body.dateOfBirth !== undefined) instructor.dateOfBirth = body.dateOfBirth ? new Date(body.dateOfBirth) : null;
  if (body.joiningDate !== undefined && body.joiningDate) instructor.joiningDate = new Date(body.joiningDate);
  if (body.publicVisible !== undefined) instructor.publicVisible = Boolean(body.publicVisible);
  if (Array.isArray(body.assignedBatchIds)) {
    await Batch.updateMany({ _id: { $in: instructor.assignedBatchIds }, instructorId: instructor._id }, { $set: { instructorId: null } });
    instructor.assignedBatchIds = body.assignedBatchIds;
    await Batch.updateMany({ _id: { $in: body.assignedBatchIds } }, { $set: { instructorId: instructor._id } });
  }
  await instructor.save();
  await logAudit({ req, action: 'UPDATE_INSTRUCTOR', entityType: 'Instructor', entityId: instructor._id, summary: `Updated instructor ${body.name || instructor._id}` });
  const populated = await Instructor.findById(instructor._id)
    .populate('userId', 'name email phone accountStatus')
    .populate('currentBeltId', 'name colour stripe order')
    .populate('assignedBatchIds', 'batchName trainingDays startTime endTime');
  return sendSuccess(res, populated, 'Instructor updated.');
});

export const updateInstructorStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['active', 'inactive', 'blocked'].includes(status)) throw new AppError('Invalid status.', 400, 'INVALID_STATUS');
  const instructor = await Instructor.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!instructor) throw new AppError('Instructor not found.', 404, 'NOT_FOUND');
  const userStatus = status === 'active' ? 'active' : status === 'blocked' ? 'suspended' : 'inactive';
  await User.findByIdAndUpdate(instructor.userId, {
    $set: { accountStatus: userStatus, ...(status !== 'active' ? { refreshTokenHash: null } : {}) },
  });
  await logAudit({ req, action: 'CHANGE_INSTRUCTOR_STATUS', entityType: 'Instructor', entityId: instructor._id, summary: `Set instructor status to ${status}` });
  return sendSuccess(res, instructor, `Instructor marked ${status}.`);
});

export const uploadInstructorPhoto = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('No image file uploaded.', 400, 'FILE_REQUIRED');
  const uploaded = await uploadBufferToCloud(req.file, { subfolder: 'instructors', resourceType: 'image' });
  const instructor = await Instructor.findByIdAndUpdate(req.params.id, { $set: { photoUrl: uploaded.url } }, { new: true });
  if (!instructor) throw new AppError('Instructor not found.', 404, 'NOT_FOUND');
  return sendSuccess(res, { url: uploaded.url, instructor }, 'Instructor photo updated.');
});

export const deleteInstructor = asyncHandler(async (req, res) => {
  const instructor = await Instructor.findById(req.params.id);
  if (!instructor) throw new AppError('Instructor not found.', 404, 'NOT_FOUND');
  await Batch.updateMany({ instructorId: instructor._id }, { $set: { instructorId: null } });
  await Student.updateMany({ instructorId: instructor._id }, { $set: { instructorId: null } });
  await User.findByIdAndDelete(instructor.userId);
  await instructor.deleteOne();
  await logAudit({ req, action: 'DELETE_INSTRUCTOR', entityType: 'Instructor', entityId: req.params.id, summary: 'Deleted instructor account and profile' });
  return sendSuccess(res, null, 'Instructor deleted successfully.');
});
