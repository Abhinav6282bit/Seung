import { Attendance, Batch, Student } from '../models/index.js';
import { AppError, asyncHandler, normalizeDateOnly, sendSuccess } from '../utils/apiHelpers.js';
import { ROLES } from '../utils/constants.js';
import { getInstructorForUser } from '../middleware/auth.js';
import { logAudit } from '../services/auditService.js';
import { checkAndSendConsecutiveAbsentAlert } from '../services/absentAlertService.js';

export const markAttendance = asyncHandler(async (req, res) => {
  const { batchId = null, sessionDate, records } = req.body;
  const dateObj = normalizeDateOnly(sessionDate);
  if (!dateObj) throw new AppError('Invalid session date.', 400, 'INVALID_DATE');

  let resolvedBatchId = batchId || null;
  let batchName = 'All Active Students';
  if (resolvedBatchId) {
    const batch = await Batch.findById(resolvedBatchId);
    if (!batch) throw new AppError('Batch not found.', 404, 'BATCH_NOT_FOUND');
    batchName = batch.batchName;
    if (req.user.role === ROLES.INSTRUCTOR) {
      const inst = await getInstructorForUser(req.user._id);
      if (!inst || String(batch.instructorId) !== String(inst._id)) throw new AppError('Not assigned to this batch.', 403, 'FORBIDDEN_BATCH');
    }
  }

  const existing = await Attendance.find({
    batchId: resolvedBatchId,
    sessionDate: dateObj,
    studentId: { $in: records.map((r) => r.studentId) },
  });
  const existingSet = new Set(existing.map((e) => String(e.studentId)));
  const created = [];
  for (const r of records) {
    if (existingSet.has(String(r.studentId))) continue;
    created.push(await Attendance.create({
      studentId: r.studentId,
      batchId: resolvedBatchId,
      sessionDate: dateObj,
      status: r.status,
      remarks: r.remarks || '',
      markedBy: req.user._id,
    }));
  }
  if (!created.length) throw new AppError('Attendance already recorded for these students on this date.', 409, 'DUPLICATE_ATTENDANCE');
  const absentStudents = created.filter((r) => r.status === 'absent').map((r) => r.studentId);
  const alertResults = await Promise.all(
    absentStudents.map((sid) => checkAndSendConsecutiveAbsentAlert({ studentId: sid }).catch(() => ({ triggered: false })))
  );
  const triggeredAlerts = alertResults.filter((a) => a.triggered);
  await logAudit({ req, action: 'MARK_ATTENDANCE', entityType: 'Attendance', entityId: resolvedBatchId || 'all', summary: `Marked ${created.length} records for ${batchName}${triggeredAlerts.length ? ` (${triggeredAlerts.length} 2-day absent alert(s) sent)` : ''}` });
  const msg = triggeredAlerts.length
    ? `Attendance saved for ${created.length} student(s). Auto 2-day absent alert sent for ${triggeredAlerts.map((a) => a.studentName).join(', ')}!`
    : `Attendance saved for ${created.length} student(s).`;
  return sendSuccess(res, { savedCount: created.length, records: created, absentAlertsTriggered: triggeredAlerts.length }, msg, 201);
});

export const listAttendance = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.batchId) filter.batchId = req.query.batchId;
  if (req.query.sessionDate) filter.sessionDate = normalizeDateOnly(req.query.sessionDate);
  const records = await Attendance.find(filter)
    .populate('studentId', 'serialNumber studentId personalDetails.fullName')
    .populate('batchId', 'batchName')
    .sort({ sessionDate: -1 })
    .limit(500);
  return sendSuccess(res, records);
});

export const getStudentAttendance = asyncHandler(async (req, res) => {
  const records = await Attendance.find({ studentId: req.targetStudent._id }).populate('batchId', 'batchName').sort({ sessionDate: -1 });
  const totalClasses = records.length, presentClasses = records.filter((r) => r.status === 'present').length, lateClasses = records.filter((r) => r.status === 'late').length;
  return sendSuccess(res, { summary: { totalClasses, presentClasses, lateClasses, absentClasses: records.filter((r) => r.status === 'absent').length, percentage: totalClasses ? Math.round(((presentClasses + lateClasses) / totalClasses) * 100) : 0 }, records });
});

export const updateAttendance = asyncHandler(async (req, res) => {
  const record = await Attendance.findById(req.params.id);
  if (!record) throw new AppError('Attendance record not found.', 404, 'NOT_FOUND');
  const nextStatus = req.body.status;
  if (nextStatus && !['present', 'absent'].includes(nextStatus)) {
    throw new AppError('Status must be either present or absent.', 400, 'INVALID_STATUS');
  }
  if (nextStatus && nextStatus !== record.status) {
    const defaultReason = req.user.role === ROLES.INSTRUCTOR ? 'Updated by instructor (late arrival / correction)' : 'Admin correction';
    record.correctionHistory.push({
      previousStatus: record.status,
      newStatus: nextStatus,
      reason: req.body.reason || defaultReason,
      correctedBy: req.user._id,
    });
    record.status = nextStatus;
  }
  if (req.body.remarks !== undefined) record.remarks = req.body.remarks;
  await record.save();
  let alertInfo = { triggered: false };
  if (record.status === 'absent') {
    alertInfo = await checkAndSendConsecutiveAbsentAlert({ studentId: record.studentId }).catch(() => ({ triggered: false }));
  }
  await logAudit({
    req,
    action: 'UPDATE_ATTENDANCE',
    entityType: 'Attendance',
    entityId: record._id,
    summary: `Updated attendance status to ${record.status}${alertInfo.triggered ? ' (2-day absent alert sent)' : ''}`,
  });
  const msg = alertInfo.triggered
    ? `Attendance updated to absent. Auto 2-day absent alert sent for ${alertInfo.studentName}!`
    : `Attendance updated to ${record.status}.`;
  return sendSuccess(res, { ...record.toObject(), absentAlertTriggered: alertInfo.triggered }, msg);
});

export const getAttendanceSummary = asyncHandler(async (req, res) => {
  const now = new Date();
  const defaultFrom = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-01`;
  const defaultTo = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-${String(now.getUTCDate()).padStart(2, '0')}`;

  const fromStr = req.query.from || defaultFrom;
  const toStr = req.query.to || defaultTo;
  const fromDate = normalizeDateOnly(fromStr);
  const toDate = normalizeDateOnly(toStr);
  if (!fromDate || !toDate) throw new AppError('Invalid date range.', 400, 'INVALID_DATE');
  if (fromDate > toDate) throw new AppError('From date cannot be after To date.', 400, 'INVALID_RANGE');

  const toEnd = new Date(toDate);
  toEnd.setUTCHours(23, 59, 59, 999);

  const [students, records] = await Promise.all([
    Student.find({ status: 'active' })
      .populate('currentBeltId', 'name colour stripe order')
      .sort({ serialNumber: 1, createdAt: 1 }),
    Attendance.find({ sessionDate: { $gte: fromDate, $lte: toEnd } }).select('studentId sessionDate status'),
  ]);

  const statsMap = new Map();
  const distinctDates = new Set();
  for (const r of records) {
    const key = String(r.studentId);
    const dateKey = new Date(r.sessionDate).toISOString().slice(0, 10);
    distinctDates.add(dateKey);
    if (!statsMap.has(key)) statsMap.set(key, { presentClasses: 0, absentClasses: 0, totalClasses: 0 });
    const entry = statsMap.get(key);
    entry.totalClasses += 1;
    if (r.status === 'present' || r.status === 'late') entry.presentClasses += 1;
    else if (r.status === 'absent') entry.absentClasses += 1;
  }

  const rows = students.map((s, idx) => {
    const st = statsMap.get(String(s._id)) || { presentClasses: 0, absentClasses: 0, totalClasses: 0 };
    const percentage = st.totalClasses > 0 ? Math.round((st.presentClasses / st.totalClasses) * 100) : 0;
    return {
      _id: s._id,
      serialNumber: s.serialNumber ?? idx + 1,
      studentId: s.studentId,
      fullName: s.personalDetails?.fullName || 'Unnamed',
      profilePhotoUrl: s.personalDetails?.profilePhotoUrl || '',
      currentBelt: s.currentBeltId || null,
      presentClasses: st.presentClasses,
      absentClasses: st.absentClasses,
      totalClasses: st.totalClasses,
      percentage,
    };
  });

  const totalPresentMarks = rows.reduce((acc, r) => acc + r.presentClasses, 0);
  const totalAbsentMarks = rows.reduce((acc, r) => acc + r.absentClasses, 0);
  const totalClassMarks = rows.reduce((acc, r) => acc + r.totalClasses, 0);
  const averagePercentage = totalClassMarks > 0 ? Math.round((totalPresentMarks / totalClassMarks) * 100) : 0;

  return sendSuccess(res, {
    from: fromStr,
    to: toStr,
    overview: {
      totalStudents: rows.length,
      totalSessions: distinctDates.size,
      totalPresentMarks,
      totalAbsentMarks,
      averagePercentage,
    },
    rows,
  });
});

export const getBatchRoster = asyncHandler(async (req, res) => {
  const { batchId, sessionDate } = req.query;
  const studentFilter = { status: 'active' };
  let batch = null;
  if (batchId) {
    batch = await Batch.findById(batchId);
    if (!batch) throw new AppError('Batch not found.', 404, 'BATCH_NOT_FOUND');
    studentFilter.batchId = batchId;
  }
  const students = await Student.find(studentFilter)
    .populate('currentBeltId', 'name colour stripe order')
    .sort({ serialNumber: 1, createdAt: 1 });
  let map = {};
  if (sessionDate) {
    const existing = await Attendance.find({ batchId: batchId || null, sessionDate: normalizeDateOnly(sessionDate) });
    map = Object.fromEntries(existing.map((e) => [String(e.studentId), e]));
  }
  return sendSuccess(res, {
    batch,
    students: students.map((s) => ({ ...s.toObject(), existingAttendance: map[String(s._id)] || null })),
  });
});
