import { Certificate, Medal, Competition, Student } from '../models/index.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiHelpers.js';
import { generateCertificateNumber } from '../services/idService.js';
import { streamCertificatePdf, streamCompetitionRegistrationPdf, streamTableReportPdf } from '../services/pdfService.js';
import { getOrCreateSettings } from '../services/reminderService.js';
import { canAccessStudent } from '../middleware/auth.js';
import { uploadBufferToCloud } from '../services/uploadService.js';
import { ROLES } from '../utils/constants.js';

export const createCertificate = asyncHandler(async (req, res) => {
  const cert = await Certificate.create({ ...req.body, certificateNumber: req.body.certificateNumber || await generateCertificateNumber(), issueDate: req.body.issueDate ? new Date(req.body.issueDate) : new Date(), issuedBy: req.user._id });
  return sendSuccess(res, cert, 'Certificate created.', 201);
});
export const listCertificates = asyncHandler(async (_req, res) => sendSuccess(res, await Certificate.find({ status: 'active' }).populate('studentId', 'studentId personalDetails.fullName').sort({ issueDate: -1 })));
export const getStudentCertificates = asyncHandler(async (req, res) => sendSuccess(res, await Certificate.find({ studentId: req.targetStudent._id, status: 'active' }).sort({ issueDate: -1 })));
export const downloadCertificate = asyncHandler(async (req, res) => {
  const cert = await Certificate.findById(req.params.id);
  if (!cert) throw new AppError('Certificate not found.', 404);
  const access = await canAccessStudent(req.user, cert.studentId);
  if (!access.allowed) throw new AppError('Forbidden.', 403);
  streamCertificatePdf(res, { certificate: cert, student: access.student, settings: await getOrCreateSettings() });
});
export const createMedal = asyncHandler(async (req, res) => sendSuccess(res, await Medal.create({ ...req.body, awardDate: req.body.awardDate ? new Date(req.body.awardDate) : new Date(), recordedBy: req.user._id }), 'Medal recorded.', 201));
export const listMedals = asyncHandler(async (_req, res) => sendSuccess(res, await Medal.find().populate('studentId', 'studentId personalDetails.fullName').sort({ awardDate: -1 })));
export const getStudentMedals = asyncHandler(async (req, res) => sendSuccess(res, await Medal.find({ studentId: req.targetStudent._id }).sort({ awardDate: -1 })));

// ================= COMPETITIONS & REGISTRATIONS =================

export const createCompetition = asyncHandler(async (req, res) => {
  let formTemplateUrl = req.body.formTemplateUrl || '';
  let formTemplateName = '';
  if (req.file) {
    const uploaded = await uploadBufferToCloud(req.file, { subfolder: 'competitions', resourceType: 'auto' });
    formTemplateUrl = uploaded.url;
    formTemplateName = req.file.originalname || 'registration-form';
  }
  const categories = typeof req.body.categories === 'string'
    ? req.body.categories.split(',').map((c) => c.trim()).filter(Boolean)
    : Array.isArray(req.body.categories) ? req.body.categories : ['Sparring', 'Poomsae'];

  const comp = await Competition.create({
    name: req.body.name,
    location: req.body.location || 'Venue TBD',
    date: new Date(req.body.date),
    registrationDeadline: req.body.registrationDeadline ? new Date(req.body.registrationDeadline) : null,
    categories,
    description: req.body.description || '',
    formTemplateUrl,
    formTemplateName,
    createdBy: req.user._id,
    status: 'upcoming',
  });
  return sendSuccess(res, comp, 'Competition registration opened!', 201);
});

export const listCompetitions = asyncHandler(async (_req, res) => {
  const comps = await Competition.find()
    .populate('participantIds', 'serialNumber studentId personalDetails.fullName')
    .populate({
      path: 'registrations.studentId',
      select: 'serialNumber studentId personalDetails currentBeltId guardianDetails',
      populate: { path: 'currentBeltId', select: 'name colour stripe' },
    })
    .populate('createdBy', 'name role')
    .sort({ date: -1 });
  return sendSuccess(res, comps);
});

export const updateCompetition = asyncHandler(async (req, res) => {
  const updates = { ...req.body };
  if (req.file) {
    const uploaded = await uploadBufferToCloud(req.file, { subfolder: 'competitions', resourceType: 'auto' });
    updates.formTemplateUrl = uploaded.url;
    updates.formTemplateName = req.file.originalname || 'registration-form';
  }
  return sendSuccess(res, await Competition.findByIdAndUpdate(req.params.id, updates, { new: true }));
});

export const recordCompetitionResults = asyncHandler(async (req, res) => {
  const comp = await Competition.findById(req.params.id);
  if (!comp) throw new AppError('Competition not found.', 404);
  comp.results = req.body.results || [];
  if (req.body.status) comp.status = req.body.status;
  await comp.save();
  return sendSuccess(res, comp, 'Results saved.');
});

export const submitCompetitionRegistration = asyncHandler(async (req, res) => {
  const comp = await Competition.findById(req.params.id);
  if (!comp) throw new AppError('Competition not found.', 404);

  let student = null;
  if (req.user.role === ROLES.STUDENT) {
    student = await Student.findOne({ userId: req.user._id });
  } else if (req.body.studentId) {
    student = await Student.findById(req.body.studentId);
  }
  if (!student) throw new AppError('Student profile not found.', 404, 'STUDENT_NOT_FOUND');

  let submittedFormUrl = '';
  let submittedFormName = '';
  if (req.file) {
    const uploaded = await uploadBufferToCloud(req.file, { subfolder: 'competition-submissions', resourceType: 'auto' });
    submittedFormUrl = uploaded.url;
    submittedFormName = req.file.originalname || 'filled-form';
  }

  const existing = comp.registrations.find((r) => String(r.studentId) === String(student._id));
  if (existing) {
    existing.category = req.body.category || existing.category;
    existing.ageGroup = req.body.ageGroup ?? existing.ageGroup;
    existing.weightKg = req.body.weightKg !== undefined && req.body.weightKg !== '' ? Number(req.body.weightKg) : existing.weightKg;
    existing.weightCategory = req.body.weightCategory ?? existing.weightCategory;
    existing.notes = req.body.notes ?? existing.notes;
    if (submittedFormUrl) { existing.submittedFormUrl = submittedFormUrl; existing.submittedFormName = submittedFormName; }
    existing.status = 'submitted';
    existing.submittedAt = new Date();
  } else {
    comp.registrations.push({
      studentId: student._id,
      category: req.body.category || 'Sparring',
      ageGroup: req.body.ageGroup || '',
      weightKg: req.body.weightKg !== undefined && req.body.weightKg !== '' ? Number(req.body.weightKg) : student.personalDetails?.weightKg ?? null,
      weightCategory: req.body.weightCategory || '',
      notes: req.body.notes || '',
      submittedFormUrl,
      submittedFormName,
      status: 'submitted',
      submittedAt: new Date(),
    });
    if (!comp.participantIds.some((id) => String(id) === String(student._id))) {
      comp.participantIds.push(student._id);
    }
  }

  await comp.save();
  return sendSuccess(res, comp, 'Competition registration submitted!', 201);
});

export const updateRegistrationStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['submitted', 'approved', 'rejected'].includes(status)) throw new AppError('Invalid status.', 400);
  const comp = await Competition.findById(req.params.id);
  if (!comp) throw new AppError('Competition not found.', 404);
  const reg = comp.registrations.id(req.params.regId);
  if (!reg) throw new AppError('Registration not found.', 404);
  reg.status = status;
  await comp.save();
  return sendSuccess(res, comp, `Registration marked ${status}.`);
});

export const downloadRegistrationPdf = asyncHandler(async (req, res) => {
  const comp = await Competition.findById(req.params.id);
  if (!comp) throw new AppError('Competition not found.', 404);
  const reg = comp.registrations.id(req.params.regId);
  if (!reg) throw new AppError('Registration not found.', 404);
  const access = await canAccessStudent(req.user, reg.studentId);
  if (!access.allowed) throw new AppError('Forbidden.', 403);
  const student = await Student.findById(reg.studentId).populate('currentBeltId', 'name colour stripe');
  streamCompetitionRegistrationPdf(res, { competition: comp, registration: reg, student, settings: await getOrCreateSettings() });
});

export const downloadCompetitionRosterPdf = asyncHandler(async (req, res) => {
  const comp = await Competition.findById(req.params.id).populate({
    path: 'registrations.studentId',
    select: 'serialNumber studentId personalDetails currentBeltId',
    populate: { path: 'currentBeltId', select: 'name' },
  });
  if (!comp) throw new AppError('Competition not found.', 404);
  const rows = comp.registrations || [];
  return streamTableReportPdf(res, {
    title: `${comp.name} — Registrations (${rows.length})`,
    filename: `competition-${comp.name.replace(/[^a-z0-9]/gi, '-').toLowerCase()}.pdf`,
    columns: [
      { label: 'Att#', accessor: (r) => r.studentId?.serialNumber ? `#${r.studentId.serialNumber}` : '—' },
      { label: 'Student', accessor: (r) => r.studentId?.personalDetails?.fullName || '—' },
      { label: 'Belt', accessor: (r) => r.studentId?.currentBeltId?.name || '—' },
      { label: 'Category', key: 'category' },
      { label: 'Weight', accessor: (r) => r.weightKg ? `${r.weightKg} kg` : '—' },
      { label: 'Status', key: 'status' },
    ],
    rows,
  });
});

export const deleteCertificate = asyncHandler(async (req, res) => { await Certificate.findByIdAndDelete(req.params.id); return sendSuccess(res, null, 'Certificate deleted.'); });
export const deleteMedal = asyncHandler(async (req, res) => { await Medal.findByIdAndDelete(req.params.id); return sendSuccess(res, null, 'Medal deleted.'); });
export const deleteCompetition = asyncHandler(async (req, res) => { await Competition.findByIdAndDelete(req.params.id); return sendSuccess(res, null, 'Competition deleted.'); });
