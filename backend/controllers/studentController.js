import { User, Student, Parent, Batch, BeltLevel, Attendance, FeeRecord, BeltHistory, PracticeProgress, Certificate, Medal, Competition } from '../models/index.js';
import { AppError, asyncHandler, buildPaginationMeta, escapeRegex, parsePagination, sendSuccess } from '../utils/apiHelpers.js';
import { generateNextSerialNumber, generateStudentId } from '../services/idService.js';
import { generateTempPassword } from '../utils/tokens.js';
import { logAudit } from '../services/auditService.js';
import { getInstructorForUser, getAccessibleStudentIdsForParent } from '../middleware/auth.js';
import { ROLES } from '../utils/constants.js';
import { uploadBufferToCloud } from '../services/uploadService.js';

export const createStudent = asyncHandler(async (req, res) => {
  const data = req.body, email = data.email.toLowerCase().trim();
  if (await User.findOne({ email })) throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
  let beltId = data.currentBeltId || (await BeltLevel.findOne({ status: 'active' }).sort({ order: 1 }))?._id || null;
  const rawPassword = data.password || generateTempPassword();
  const user = await User.create({ name: data.fullName, email, phone: data.phone || '', passwordHash: await User.hashPassword(rawPassword), role: ROLES.STUDENT, mustChangePassword: !data.password });
  const [studentId, serialNumber] = await Promise.all([generateStudentId(), generateNextSerialNumber()]);
  const student = await Student.create({
    serialNumber,
    studentId, userId: user._id,
    personalDetails: {
      fullName: data.fullName,
      profilePhotoUrl: data.profilePhotoUrl || '',
      dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
      gender: data.gender || 'prefer_not_to_say',
      aadhaarNumber: (data.aadhaarNumber || '').replace(/[\s-]/g, ''),
      bloodGroup: data.bloodGroup || '',
      nationality: data.nationality || 'Indian',
      heightCm: data.heightCm === '' || data.heightCm === undefined || data.heightCm === null ? null : Number(data.heightCm),
      weightKg: data.weightKg === '' || data.weightKg === undefined || data.weightKg === null ? null : Number(data.weightKg),
      dobokSize: data.dobokSize || '',
      medicalConditions: data.medicalConditions || '',
      schoolOrOccupation: data.schoolOrOccupation || '',
      contactNumber: data.phone || '',
      whatsappNumber: data.whatsappNumber || '',
      email,
      address: data.address || '',
      city: data.city || '',
      state: data.state || 'Kerala',
      pinCode: data.pinCode || '',
    },
    guardianDetails: { name: data.guardianName || '', contactNumber: data.guardianPhone || '', email: data.guardianEmail || '', relationship: data.guardianRelationship || 'Parent' },
    emergencyContact: { name: data.emergencyName || '', phone: data.emergencyPhone || '', relationship: data.emergencyRelationship || '' },
    joiningDate: data.joiningDate ? new Date(data.joiningDate) : new Date(),
    currentBeltId: beltId, batchId: data.batchId || null, instructorId: data.instructorId || null, monthlyFee: data.monthlyFee ?? null, notes: data.notes || '',
  });
  if (data.batchId) await Batch.findByIdAndUpdate(data.batchId, { $addToSet: { studentIds: student._id } });
  if (beltId) await BeltHistory.create({ studentId: student._id, previousBelt: null, newBelt: beltId, promotionDate: student.joiningDate, approvedBy: req.user._id, remarks: 'Initial belt assigned at admission' });
  let parentCredentials = null;
  if (data.createParentAccount && data.guardianEmail) {
    const gEmail = data.guardianEmail.toLowerCase().trim();
    let parentUser = await User.findOne({ email: gEmail });
    if (!parentUser) {
      const parentTempPassword = data.parentPassword || generateTempPassword();
      parentUser = await User.create({ name: data.guardianName || `Parent of ${data.fullName}`, email: gEmail, phone: data.guardianPhone || '', passwordHash: await User.hashPassword(parentTempPassword), role: ROLES.PARENT, mustChangePassword: !data.parentPassword });
      parentCredentials = { email: gEmail, temporaryPassword: parentTempPassword };
    }
    if (parentUser.role === ROLES.PARENT) await Parent.findOneAndUpdate({ userId: parentUser._id }, { $addToSet: { linkedStudentIds: student._id } }, { upsert: true });
  }
  await logAudit({ req, action: 'CREATE_STUDENT', entityType: 'Student', entityId: student._id, summary: `Admitted student ${student.studentId} (${data.fullName})` });
  const populated = await Student.findById(student._id).populate('currentBeltId', 'name colour stripe order').populate('batchId', 'batchName trainingDays startTime endTime');
  return sendSuccess(res, { student: populated, credentials: { email, temporaryPassword: data.password ? undefined : rawPassword }, parentCredentials }, 'Student admitted.', 201);
});

export const listStudents = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};
  if (req.user.role === ROLES.PARENT) filter._id = { $in: await getAccessibleStudentIdsForParent(req.user._id) };
  else if (req.user.role === ROLES.STUDENT) filter.userId = req.user._id;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.batchId) filter.batchId = req.query.batchId;
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), 'i');
    const cond = [{ studentId: rx }, { 'personalDetails.fullName': rx }, { 'personalDetails.email': rx }, { 'guardianDetails.name': rx }];
    if (filter.$or) { filter.$and = [{ $or: filter.$or }, { $or: cond }]; delete filter.$or; } else filter.$or = cond;
  }
  const [students, total] = await Promise.all([
    Student.find(filter).populate('currentBeltId', 'name colour stripe order').populate('batchId', 'batchName trainingDays startTime endTime').populate({ path: 'instructorId', populate: { path: 'userId', select: 'name' } }).sort({ serialNumber: 1, createdAt: 1 }).skip(skip).limit(limit),
    Student.countDocuments(filter),
  ]);
  return sendSuccess(res, students, 'Students retrieved.', 200, buildPaginationMeta({ total, page, limit }));
});

export const getStudentById = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.targetStudent._id).populate('userId', 'name email phone accountStatus lastLogin').populate('currentBeltId', 'name colour stripe order requirements').populate('batchId', 'batchName trainingDays startTime endTime roomOrMat').populate({ path: 'instructorId', populate: { path: 'userId', select: 'name email phone' } });
  const [attendanceRecords, beltHistory, practiceRecords, feeRecords, certificates, medals, competitions, totalAtt, presentAtt, absentAtt] = await Promise.all([
    Attendance.find({ studentId: student._id }).sort({ sessionDate: -1 }).limit(30).populate('batchId', 'batchName'),
    BeltHistory.find({ studentId: student._id }).sort({ promotionDate: -1 }).populate('previousBelt', 'name colour stripe').populate('newBelt', 'name colour stripe').populate('approvedBy', 'name'),
    PracticeProgress.find({ studentId: student._id }).sort({ trainingDate: -1 }).limit(40).populate('recordedBy', 'name'),
    req.user.role === ROLES.INSTRUCTOR ? Promise.resolve([]) : FeeRecord.find({ studentId: student._id }).sort({ feeMonth: -1 }).limit(18),
    Certificate.find({ studentId: student._id, status: 'active' }).sort({ issueDate: -1 }),
    Medal.find({ studentId: student._id }).sort({ awardDate: -1 }).populate('competitionId', 'name date location'),
    Competition.find({ participantIds: student._id }).sort({ date: -1 }),
    Attendance.countDocuments({ studentId: student._id }),
    Attendance.countDocuments({ studentId: student._id, status: { $in: ['present', 'late'] } }),
    Attendance.countDocuments({ studentId: student._id, status: 'absent' }),
  ]);
  return sendSuccess(res, { student, attendanceSummary: { totalClasses: totalAtt, presentClasses: presentAtt, absentClasses: absentAtt, percentage: totalAtt > 0 ? Math.round((presentAtt / totalAtt) * 100) : 0 }, attendanceRecords, beltHistory, practiceRecords, feeRecords, certificates, medals, competitions });
});

export const updateStudent = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) throw new AppError('Student not found.', 404, 'STUDENT_NOT_FOUND');
  const body = req.body;
  if (body.fullName) { student.personalDetails.fullName = body.fullName; await User.findByIdAndUpdate(student.userId, { name: body.fullName }); }
  if (req.user.role === ROLES.ADMIN) {
    if (body.email !== undefined && body.email) {
      const nextEmail = String(body.email).toLowerCase().trim();
      if (await User.exists({ email: nextEmail, _id: { $ne: student.userId } })) throw new AppError('Email already in use.', 409, 'EMAIL_EXISTS');
      student.personalDetails.email = nextEmail;
      await User.findByIdAndUpdate(student.userId, { email: nextEmail });
    }
    if (body.password && String(body.password).trim()) {
      if (String(body.password).trim().length < 8) throw new AppError('Password must be at least 8 characters.', 400, 'WEAK_PASSWORD');
      const hash = await User.hashPassword(String(body.password).trim());
      await User.findByIdAndUpdate(student.userId, { $set: { passwordHash: hash, mustChangePassword: false, refreshTokenHash: null } });
    }
  }
  if (body.phone !== undefined) { student.personalDetails.contactNumber = body.phone; await User.findByIdAndUpdate(student.userId, { phone: body.phone }); }
  if (body.whatsappNumber !== undefined) student.personalDetails.whatsappNumber = body.whatsappNumber;
  if (body.dateOfBirth !== undefined) student.personalDetails.dateOfBirth = body.dateOfBirth ? new Date(body.dateOfBirth) : null;
  if (body.gender) student.personalDetails.gender = body.gender;
  if (body.aadhaarNumber !== undefined) {
    const clean = String(body.aadhaarNumber).replace(/[\s-]/g, '');
    if (clean && !/^\d{12}$/.test(clean)) throw new AppError('Aadhaar number must be exactly 12 digits.', 400, 'INVALID_AADHAAR');
    student.personalDetails.aadhaarNumber = clean;
  }
  ['bloodGroup', 'nationality', 'dobokSize', 'medicalConditions', 'schoolOrOccupation', 'address', 'city', 'state', 'pinCode', 'profilePhotoUrl'].forEach((f) => {
    if (body[f] !== undefined) student.personalDetails[f] = body[f];
  });
  if (body.heightCm !== undefined) student.personalDetails.heightCm = body.heightCm === '' || body.heightCm === null ? null : Number(body.heightCm);
  if (body.weightKg !== undefined) student.personalDetails.weightKg = body.weightKg === '' || body.weightKg === null ? null : Number(body.weightKg);
  if (body.guardianName !== undefined) student.guardianDetails.name = body.guardianName;
  if (body.guardianPhone !== undefined) student.guardianDetails.contactNumber = body.guardianPhone;
  if (body.guardianEmail !== undefined) student.guardianDetails.email = body.guardianEmail;
  if (body.guardianRelationship !== undefined) student.guardianDetails.relationship = body.guardianRelationship;
  if (body.emergencyName !== undefined) student.emergencyContact.name = body.emergencyName;
  if (body.emergencyPhone !== undefined) student.emergencyContact.phone = body.emergencyPhone;
  if (body.emergencyRelationship !== undefined) student.emergencyContact.relationship = body.emergencyRelationship;
  if (body.notes !== undefined) student.notes = body.notes;
  if (body.batchId !== undefined && String(body.batchId || '') !== String(student.batchId || '')) {
    if (student.batchId) await Batch.findByIdAndUpdate(student.batchId, { $pull: { studentIds: student._id } });
    student.batchId = body.batchId || null;
    if (student.batchId) await Batch.findByIdAndUpdate(student.batchId, { $addToSet: { studentIds: student._id } });
  }
  if (body.instructorId !== undefined) student.instructorId = body.instructorId || null;
  if (body.monthlyFee !== undefined) student.monthlyFee = body.monthlyFee === '' ? null : Number(body.monthlyFee);
  if (body.currentBeltId && String(body.currentBeltId) !== String(student.currentBeltId || '')) {
    const prev = student.currentBeltId; student.currentBeltId = body.currentBeltId;
    await BeltHistory.create({ studentId: student._id, previousBelt: prev, newBelt: body.currentBeltId, promotionDate: new Date(), approvedBy: req.user._id, remarks: body.beltChangeRemarks || 'Updated by admin' });
  }
  await student.save();
  return sendSuccess(res, student, 'Student updated.');
});

export const updateStudentStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['active', 'inactive', 'blocked', 'suspended', 'graduated'].includes(status)) throw new AppError('Invalid status.', 400, 'INVALID_STATUS');
  const student = await Student.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!student) throw new AppError('Student not found.', 404, 'STUDENT_NOT_FOUND');
  const userStatus = status === 'active' || status === 'graduated' ? 'active' : (status === 'blocked' || status === 'suspended') ? 'suspended' : 'inactive';
  await User.findByIdAndUpdate(student.userId, { $set: { accountStatus: userStatus, ...(userStatus !== 'active' ? { refreshTokenHash: null } : {}) } });
  await logAudit({ req, action: 'CHANGE_STUDENT_STATUS', entityType: 'Student', entityId: student._id, summary: `Set ${student.studentId} status to ${status}` });
  return sendSuccess(res, student, `Status updated to ${status}.`);
});
export const deleteStudent = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) throw new AppError('Student not found.', 404, 'STUDENT_NOT_FOUND');
  await Promise.all([
    Batch.updateMany({ studentIds: student._id }, { $pull: { studentIds: student._id } }),
    Parent.updateMany({ linkedStudentIds: student._id }, { $pull: { linkedStudentIds: student._id } }),
    Attendance.deleteMany({ studentId: student._id }),
    BeltHistory.deleteMany({ studentId: student._id }),
    PracticeProgress.deleteMany({ studentId: student._id }),
    User.findByIdAndDelete(student.userId),
  ]);
  await student.deleteOne();
  await logAudit({ req, action: 'DELETE_STUDENT', entityType: 'Student', entityId: req.params.id, summary: `Deleted student ${student.studentId} (${student.personalDetails?.fullName})` });
  return sendSuccess(res, null, 'Student deleted successfully.');
});
export const uploadStudentPhoto = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('No image file uploaded.', 400, 'FILE_REQUIRED');
  const uploaded = await uploadBufferToCloud(req.file, { subfolder: 'students', resourceType: 'image' });
  const student = await Student.findByIdAndUpdate(req.params.id, { $set: { 'personalDetails.profilePhotoUrl': uploaded.url } }, { new: true });
  return sendSuccess(res, { url: uploaded.url, student }, 'Profile photo updated.');
});
export const linkParentToStudent = asyncHandler(async (req, res) => {
  const { name, email, phone, password, relationship = 'Parent' } = req.body;
  const student = await Student.findById(req.params.id);
  if (!student) throw new AppError('Student not found.', 404, 'STUDENT_NOT_FOUND');
  const normEmail = email.toLowerCase().trim();
  let parentUser = await User.findOne({ email: normEmail }), tempPassword = null;
  if (!parentUser) {
    tempPassword = password || generateTempPassword();
    parentUser = await User.create({ name: name || `Parent of ${student.personalDetails.fullName}`, email: normEmail, phone: phone || '', passwordHash: await User.hashPassword(tempPassword), role: ROLES.PARENT, mustChangePassword: !password });
  } else if (parentUser.role !== ROLES.PARENT) throw new AppError('Email belongs to a non-parent account.', 409, 'ROLE_CONFLICT');
  const parent = await Parent.findOneAndUpdate({ userId: parentUser._id }, { $addToSet: { linkedStudentIds: student._id }, $set: { 'relationshipDetails.relationship': relationship } }, { upsert: true, new: true }).populate('userId', 'name email phone');
  return sendSuccess(res, { parent, credentials: tempPassword ? { email: normEmail, temporaryPassword: tempPassword } : null }, 'Parent linked.');
});
