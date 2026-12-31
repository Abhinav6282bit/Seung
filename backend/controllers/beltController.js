import { BeltLevel, BeltExamination, BeltHistory, Student } from '../models/index.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiHelpers.js';
import { DEFAULT_BELT_LEVELS } from '../utils/constants.js';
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
  const exams = await BeltExamination.find().populate({ path: 'results.studentId', select: 'studentId personalDetails.fullName' }).populate('results.currentBeltId', 'name colour stripe order').populate('results.targetBeltId', 'name colour stripe order').sort({ examinationDate: -1 });
  return sendSuccess(res, exams);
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
    if (incoming.confirmPromotion === true && entry.result === 'passed' && !entry.promotionConfirmed && entry.targetBeltId) {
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
