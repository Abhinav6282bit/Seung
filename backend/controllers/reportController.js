import { Student, Attendance, FeeRecord, Payment, BeltHistory, BeltExamination, PracticeProgress, Competition, Medal, Certificate, AuditLog } from '../models/index.js';
import { AppError, asyncHandler, sendSuccess, toCsv } from '../utils/apiHelpers.js';
import { streamTableReportPdf } from '../services/pdfService.js';

function sendExport(res, { format, title, filenameBase, columns, rows }) {
  if (format === 'csv' || format === 'excel') {
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filenameBase}.csv"`);
    return res.send('\uFEFF' + toCsv(columns, rows));
  }
  if (format === 'pdf') return streamTableReportPdf(res, { title, columns, rows, filename: `${filenameBase}.pdf` });
  return sendSuccess(res, { title, count: rows.length, rows });
}

export const generateReport = asyncHandler(async (req, res) => {
  const { type } = req.params, { format = 'json' } = req.query;
  if (type === 'students') {
    const rows = await Student.find().populate('currentBeltId', 'name').populate('batchId', 'batchName').lean();
    return sendExport(res, { format, title: 'Student Directory', filenameBase: 'students-report', columns: [{ label: 'Att No', accessor: (r) => (r.serialNumber ? `#${r.serialNumber}` : '—') }, { label: 'Name', accessor: (r) => r.personalDetails?.fullName }, { label: 'Belt', accessor: (r) => r.currentBeltId?.name || '—' }, { label: 'Batch', accessor: (r) => r.batchId?.batchName || '—' }, { label: 'Status', key: 'status' }], rows });
  }
  if (type === 'attendance') {
    const rows = await Attendance.find().populate('studentId', 'studentId personalDetails.fullName').populate('batchId', 'batchName').sort({ sessionDate: -1 }).lean();
    return sendExport(res, { format, title: 'Attendance Report', filenameBase: 'attendance-report', columns: [{ label: 'Date', accessor: (r) => new Date(r.sessionDate).toISOString().slice(0, 10) }, { label: 'Student', accessor: (r) => r.studentId?.personalDetails?.fullName }, { label: 'Batch', accessor: (r) => r.batchId?.batchName }, { label: 'Status', key: 'status' }], rows });
  }
  if (type === 'fee-collection' || type === 'monthly-revenue') {
    const rows = await Payment.find({ paymentStatus: 'confirmed' }).populate('studentId', 'personalDetails.fullName').sort({ paymentDate: -1 }).lean();
    return sendExport(res, { format, title: 'Fee Collection Report', filenameBase: 'fee-collection-report', columns: [{ label: 'Receipt', key: 'receiptNumber' }, { label: 'Student', accessor: (r) => r.studentId?.personalDetails?.fullName }, { label: 'Method', key: 'paymentMethod' }, { label: 'Amount (INR)', key: 'amount' }], rows });
  }
  if (type === 'pending-fees') {
    const rows = await FeeRecord.find({ paymentStatus: { $in: ['pending', 'partial', 'overdue'] } }).populate('studentId', 'studentId personalDetails.fullName').lean();
    return sendExport(res, { format, title: 'Pending Fees Report', filenameBase: 'pending-fees-report', columns: [{ label: 'Student', accessor: (r) => r.studentId?.personalDetails?.fullName }, { label: 'Month', key: 'feeMonth' }, { label: 'Due (INR)', key: 'amountDue' }, { label: 'Status', key: 'paymentStatus' }], rows });
  }
  if (type === 'belt-progression') {
    const rows = await BeltHistory.find().populate('studentId', 'personalDetails.fullName').populate('newBelt', 'name').lean();
    return sendExport(res, { format, title: 'Belt Progression', filenameBase: 'belt-progression-report', columns: [{ label: 'Date', accessor: (r) => new Date(r.promotionDate).toISOString().slice(0, 10) }, { label: 'Student', accessor: (r) => r.studentId?.personalDetails?.fullName }, { label: 'Belt', accessor: (r) => r.newBelt?.name }], rows });
  }
  if (type === 'examinations') {
    const rows = await BeltExamination.find().lean();
    return sendExport(res, { format, title: 'Belt Examinations', filenameBase: 'examinations-report', columns: [{ label: 'Exam', key: 'examinationName' }, { label: 'Date', accessor: (r) => new Date(r.examinationDate).toISOString().slice(0, 10) }, { label: 'Status', key: 'status' }], rows });
  }
  if (type === 'practice') {
    const rows = await PracticeProgress.find().populate('studentId', 'personalDetails.fullName').lean();
    return sendExport(res, { format, title: 'Practice Progress', filenameBase: 'practice-report', columns: [{ label: 'Student', accessor: (r) => r.studentId?.personalDetails?.fullName }, { label: 'Category', key: 'category' }, { label: 'Skill', key: 'skillName' }, { label: 'Score', key: 'score' }], rows });
  }
  if (type === 'competitions') {
    const rows = await Competition.find().lean();
    return sendExport(res, { format, title: 'Competitions', filenameBase: 'competitions-report', columns: [{ label: 'Name', key: 'name' }, { label: 'Location', key: 'location' }, { label: 'Date', accessor: (r) => new Date(r.date).toISOString().slice(0, 10) }], rows });
  }
  if (type === 'achievements') {
    const [medals, certs] = await Promise.all([Medal.find().populate('studentId', 'personalDetails.fullName').lean(), Certificate.find({ status: 'active' }).populate('studentId', 'personalDetails.fullName').lean()]);
    const rows = [...medals.map((m) => ({ type: 'Medal', student: m.studentId?.personalDetails?.fullName, detail: m.medalType })), ...certs.map((c) => ({ type: 'Certificate', student: c.studentId?.personalDetails?.fullName, detail: c.certificateTitle }))];
    return sendExport(res, { format, title: 'Medals & Certificates', filenameBase: 'achievements-report', columns: [{ label: 'Type', key: 'type' }, { label: 'Student', key: 'student' }, { label: 'Detail', key: 'detail' }], rows });
  }
  throw new AppError(`Unknown report type: ${type}`, 400);
});
export const listAuditLogs = asyncHandler(async (_req, res) => sendSuccess(res, await AuditLog.find().populate('actorId', 'name role').sort({ createdAt: -1 }).limit(150)));
