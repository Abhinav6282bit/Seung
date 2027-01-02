import { BeltLevel, BeltExamination, BeltHistory, Student, Championship } from '../models/index.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiHelpers.js';
import { DEFAULT_BELT_LEVELS, ROLES } from '../utils/constants.js';
import { logAudit } from '../services/auditService.js';

export const listBelts = asyncHandler(async (_req, res) => sendSuccess(res, await BeltLevel.find().sort({ order: 1 })));
export const createBelt = asyncHandler(async (req, res) => sendSuccess(res, await BeltLevel.create(req.body), 'Belt level created.', 201));
export const updateBelt = asyncHandler(async (req, res) => sendSuccess(res, await BeltLevel.findByIdAndUpdate(req.params.id, req.body, { new: true })));
export const seedDefaultBelts = asyncHandler(async (_req, res) => {
  let inserted = 0;
  for (const level of DEFAULT_BELT_LEVELS) {
    if (!(await BeltLevel.findOne({ $or: [{ name: level.name }, { order: level.order }] }))) { await BeltLevel.create(level); inserted += 1; }
  }
  return sendSuccess(res, await BeltLevel.find().sort({ order: 1 }), `Initialized ${inserted} default belt level(s).`);
});
export const createExamination = asyncHandler(async (req, res) => {
  const { examinationName, examinationDate, location, requirements, studentIds = [], examiner, remarks } = req.body;
  const students = await Student.find({ _id: { $in: studentIds } }).populate('currentBeltId', 'order');
  const allBelts = await BeltLevel.find({ status: 'active' }).sort({ order: 1 });
  const results = students.map((s) => ({ studentId: s._id, currentBeltId: s.currentBeltId?._id || null, targetBeltId: allBelts.find((b) => b.order > (s.currentBeltId?.order ?? 0))?._id || null, result: 'pending', promotionConfirmed: false }));
  const exam = await BeltExamination.create({ examinationName, examinationDate: new Date(examinationDate), location, requirements, studentIds: students.map((s) => s._id), results, examiner, remarks });
  return sendSuccess(res, exam, 'Belt examination scheduled.', 201);
});
export const listExaminations = asyncHandler(async (_req, res) => {
  const exams = await BeltExamination.find()
    .populate({ path: 'results.studentId', select: 'serialNumber studentId personalDetails.fullName' })
    .populate('results.currentBeltId', 'name colour stripe order')
    .populate('results.targetBeltId', 'name colour stripe order')
    .sort({ examinationDate: -1 });
  return sendSuccess(res, exams);
});

export const updateExamination = asyncHandler(async (req, res) => {
  const exam = await BeltExamination.findById(req.params.id);
  if (!exam) throw new AppError('Examination not found.', 404, 'NOT_FOUND');
  const { examinationName, examinationDate, location, examiner, remarks, status, studentIds } = req.body || {};
  if (examinationName !== undefined) exam.examinationName = examinationName;
  if (examinationDate !== undefined) exam.examinationDate = new Date(examinationDate);
  if (location !== undefined) exam.location = location;
  if (examiner !== undefined) exam.examiner = examiner;
  if (remarks !== undefined) exam.remarks = remarks;
  if (status !== undefined && ['scheduled', 'completed', 'cancelled'].includes(status)) exam.status = status;

  if (Array.isArray(studentIds)) {
    const existingById = new Map(exam.results.map((r) => [String(r.studentId), r]));
    const students = await Student.find({ _id: { $in: studentIds } }).populate('currentBeltId', 'order');
    const allBelts = await BeltLevel.find({ status: 'active' }).sort({ order: 1 });
    exam.studentIds = students.map((s) => s._id);
    exam.results = students.map((s) => {
      const prev = existingById.get(String(s._id));
      if (prev) return prev;
      return {
        studentId: s._id,
        currentBeltId: s.currentBeltId?._id || null,
        targetBeltId: allBelts.find((b) => b.order > (s.currentBeltId?.order ?? 0))?._id || null,
        result: 'pending',
        promotionConfirmed: false,
      };
    });
  }

  await exam.save();
  return sendSuccess(res, exam, 'Belt examination updated.');
});
export const recommendForExamination = asyncHandler(async (req, res) => {
  const exam = await BeltExamination.findById(req.params.id);
  if (!exam) throw new AppError('Examination not found.', 404, 'NOT_FOUND');
  const entry = exam.results.find((r) => String(r.studentId) === String(req.body.studentId));
  if (entry) { entry.instructorRecommended = true; entry.recommendedBy = req.user._id; }
  await exam.save();
  return sendSuccess(res, exam, 'Student recommended.');
});
export const updateExamResults = asyncHandler(async (req, res) => {
  const exam = await BeltExamination.findById(req.params.id);
  if (!exam) throw new AppError('Examination not found.', 404, 'NOT_FOUND');
  for (const incoming of (req.body.results || [])) {
    const entry = exam.results.find((r) => String(r.studentId) === String(incoming.studentId));
    if (!entry) continue;
    if (incoming.result) entry.result = incoming.result;
    if (incoming.examinerRemarks !== undefined) entry.examinerRemarks = incoming.examinerRemarks;
    if (incoming.confirmPromotion === true && req.user.role === ROLES.ADMIN && entry.result === 'passed' && !entry.promotionConfirmed && entry.targetBeltId) {
      const student = await Student.findById(entry.studentId);
      if (student) {
        const prev = student.currentBeltId; student.currentBeltId = entry.targetBeltId; await student.save();
        await BeltHistory.create({ studentId: student._id, previousBelt: prev, newBelt: entry.targetBeltId, promotionDate: new Date(), examinationId: exam._id, approvedBy: req.user._id, remarks: entry.examinerRemarks || `Promoted via ${exam.examinationName}` });
        entry.promotionConfirmed = true; entry.promotionConfirmedBy = req.user._id; entry.promotionConfirmedAt = new Date();
        await logAudit({ req, action: 'CONFIRM_BELT_PROMOTION', entityType: 'Student', entityId: student._id, summary: `Promoted in ${exam.examinationName}` });
      }
    }
  }
  await exam.save();
  return sendSuccess(res, exam, 'Examination results updated.');
});
export const getStudentBeltHistory = asyncHandler(async (req, res) => {
  const history = await BeltHistory.find({ studentId: req.targetStudent._id }).populate('previousBelt', 'name colour stripe').populate('newBelt', 'name colour stripe').populate('approvedBy', 'name').sort({ promotionDate: -1 });
  return sendSuccess(res, { studentId: req.targetStudent._id, currentBeltId: req.targetStudent.currentBeltId, history });
});
export const deleteBelt = asyncHandler(async (req, res) => { await BeltLevel.findByIdAndDelete(req.params.id); return sendSuccess(res, null, 'Belt level deleted.'); });
export const deleteExamination = asyncHandler(async (req, res) => { await BeltExamination.findByIdAndDelete(req.params.id); return sendSuccess(res, null, 'Examination deleted.'); });

// ================= CHAMPIONSHIPS / CHAMPIONS DETAILS =================

export const listChampionships = asyncHandler(async (_req, res) => {
  const list = await Championship.find()
    .populate({ path: 'participants.studentId', select: 'serialNumber studentId personalDetails.fullName currentBeltId', populate: { path: 'currentBeltId', select: 'name colour stripe' } })
    .populate('createdBy', 'name role')
    .sort({ eventDate: -1, createdAt: -1 });
  return sendSuccess(res, list);
});

export const createChampionship = asyncHandler(async (req, res) => {
  const { title, eventDate, location = '', level = 'District', notes = '', participants = [] } = req.body || {};
  if (!title || !String(title).trim()) throw new AppError('Championship title is required.', 400, 'TITLE_REQUIRED');
  if (!eventDate) throw new AppError('Event date is required.', 400, 'DATE_REQUIRED');
  const cleanParticipants = (Array.isArray(participants) ? participants : [])
    .filter((p) => p && p.studentId)
    .map((p) => ({
      studentId: p.studentId,
      category: String(p.category || '').trim(),
      award: p.award || 'Participant',
      remarks: String(p.remarks || '').trim(),
    }));
  const doc = await Championship.create({
    title: String(title).trim(),
    eventDate: new Date(eventDate),
    location: String(location || '').trim(),
    level,
    notes: String(notes || '').trim(),
    participants: cleanParticipants,
    createdBy: req.user._id,
  });
  const populated = await Championship.findById(doc._id)
    .populate({ path: 'participants.studentId', select: 'serialNumber studentId personalDetails.fullName currentBeltId', populate: { path: 'currentBeltId', select: 'name colour stripe' } })
    .populate('createdBy', 'name role');
  return sendSuccess(res, populated, 'Championship details added.', 201);
});

export const updateChampionship = asyncHandler(async (req, res) => {
  const doc = await Championship.findById(req.params.id);
  if (!doc) throw new AppError('Championship not found.', 404, 'NOT_FOUND');
  const { title, eventDate, location, level, notes, participants } = req.body || {};
  if (title !== undefined) doc.title = String(title).trim();
  if (eventDate !== undefined) doc.eventDate = new Date(eventDate);
  if (location !== undefined) doc.location = String(location || '').trim();
  if (level !== undefined) doc.level = level;
  if (notes !== undefined) doc.notes = String(notes || '').trim();
  if (Array.isArray(participants)) {
    doc.participants = participants
      .filter((p) => p && p.studentId)
      .map((p) => ({
        studentId: p.studentId,
        category: String(p.category || '').trim(),
        award: p.award || 'Participant',
        remarks: String(p.remarks || '').trim(),
      }));
  }
  await doc.save();
  const populated = await Championship.findById(doc._id)
    .populate({ path: 'participants.studentId', select: 'serialNumber studentId personalDetails.fullName currentBeltId', populate: { path: 'currentBeltId', select: 'name colour stripe' } })
    .populate('createdBy', 'name role');
  return sendSuccess(res, populated, 'Championship details updated.');
});

export const deleteChampionship = asyncHandler(async (req, res) => {
  await Championship.findByIdAndDelete(req.params.id);
  return sendSuccess(res, null, 'Championship deleted.');
});
