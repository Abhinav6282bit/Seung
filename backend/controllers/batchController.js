import { Batch, Instructor, Student } from '../models/index.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiHelpers.js';
import { ROLES } from '../utils/constants.js';
import { getAccessibleStudentIdsForParent, getInstructorForUser } from '../middleware/auth.js';

const toMin = (t) => { const [h, m] = String(t).split(':').map(Number); return h * 60 + m; };
const overlaps = (a1, a2, b1, b2) => toMin(a1) < toMin(b2) && toMin(b1) < toMin(a2);

async function checkConflict({ instructorId, trainingDays, startTime, endTime, excludeId = null }) {
  if (toMin(startTime) >= toMin(endTime)) throw new AppError('End time must be after start time.', 400, 'INVALID_TIME');
  if (!instructorId) return;
  const q = { instructorId, status: 'active', trainingDays: { $in: trainingDays } };
  if (excludeId) q._id = { $ne: excludeId };
  for (const other of await Batch.find(q)) {
    if (overlaps(startTime, endTime, other.startTime, other.endTime)) throw new AppError(`Scheduling conflict with "${other.batchName}" (${other.startTime}–${other.endTime}).`, 409, 'SCHEDULE_CONFLICT');
  }
}
export const createBatch = asyncHandler(async (req, res) => {
  await checkConflict(req.body);
  const batch = await Batch.create(req.body);
  if (req.body.instructorId) await Instructor.findByIdAndUpdate(req.body.instructorId, { $addToSet: { assignedBatchIds: batch._id } });
  return sendSuccess(res, batch, 'Batch created.', 201);
});
export const listBatches = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === ROLES.INSTRUCTOR) filter.instructorId = (await getInstructorForUser(req.user._id))?._id || null;
  else if (req.user.role === ROLES.STUDENT) {
    const s = await Student.findOne({ userId: req.user._id });
    if (!s?.batchId) return sendSuccess(res, []);
    filter._id = s.batchId;
  } else if (req.user.role === ROLES.PARENT) {
    const batchIds = (await Student.find({ _id: { $in: await getAccessibleStudentIdsForParent(req.user._id) } }).select('batchId')).map((s) => s.batchId).filter(Boolean);
    if (!batchIds.length) return sendSuccess(res, []);
    filter._id = { $in: batchIds };
  }
  const batches = await Batch.find(filter).populate({ path: 'instructorId', populate: { path: 'userId', select: 'name email' } }).populate({ path: 'studentIds', select: 'studentId personalDetails.fullName currentBeltId status' }).sort({ startTime: 1 });
  return sendSuccess(res, batches);
});
export const updateBatch = asyncHandler(async (req, res) => {
  const batch = await Batch.findById(req.params.id);
  if (!batch) throw new AppError('Batch not found.', 404, 'BATCH_NOT_FOUND');
  await checkConflict({ instructorId: req.body.instructorId ?? batch.instructorId, trainingDays: req.body.trainingDays || batch.trainingDays, startTime: req.body.startTime || batch.startTime, endTime: req.body.endTime || batch.endTime, excludeId: batch._id });
  Object.assign(batch, req.body); await batch.save();
  return sendSuccess(res, batch, 'Batch updated.');
});
export const deleteBatch = asyncHandler(async (req, res) => {
  const batch = await Batch.findById(req.params.id);
  if (!batch) throw new AppError('Batch not found.', 404, 'BATCH_NOT_FOUND');
  await Instructor.updateMany({ assignedBatchIds: batch._id }, { $pull: { assignedBatchIds: batch._id } });
  await Student.updateMany({ batchId: batch._id }, { $set: { batchId: null } });
  await batch.deleteOne();
  return sendSuccess(res, null, 'Batch deleted.');
});
