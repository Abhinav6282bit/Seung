import { FeeReminder, FeeRecord, Student } from '../models/index.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiHelpers.js';
import { dispatchFeeReminder, formatFeeMonthLabel, getOrCreateSettings, renderFeeMessage, runScheduledFeeReminders } from '../services/reminderService.js';
import { getChannelStatus } from '../services/notificationService.js';

export const getReminderChannelStatus = asyncHandler(async (_req, res) => {
  const settings = await getOrCreateSettings();
  return sendSuccess(res, { channels: getChannelStatus(), templates: settings.reminderTemplates, feeSettings: settings.feeSettings });
});

export const getUnpaidStudents = asyncHandler(async (req, res) => {
  const now = new Date();
  const defaultMonth = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const feeMonth = /^\d{4}-\d{2}$/.test(req.query.feeMonth || '') ? req.query.feeMonth : defaultMonth;
  const settings = await getOrCreateSettings();
  const defaultFee = Number(settings?.feeSettings?.defaultMonthlyFee ?? 1000);

  const [students, feeRecords, recentAlerts] = await Promise.all([
    Student.find({ status: 'active' })
      .populate('currentBeltId', 'name colour stripe order')
      .sort({ serialNumber: 1, createdAt: 1 })
      .lean(),
    FeeRecord.find({ feeMonth }).lean(),
    FeeReminder.find({ channel: 'in_app', deliveryStatus: 'sent' })
      .sort({ createdAt: -1 })
      .limit(400)
      .lean(),
  ]);

  const feeMap = new Map(feeRecords.map((f) => [String(f.studentId), f]));
  const alertMap = new Map();
  for (const a of recentAlerts) {
    const key = String(a.studentId);
    if (!alertMap.has(key)) alertMap.set(key, a);
  }

  const unpaid = [];
  let totalPendingAmount = 0;

  for (let i = 0; i < students.length; i += 1) {
    const s = students[i];
    const rec = feeMap.get(String(s._id));
    if (rec && (rec.paymentStatus === 'paid' || rec.paymentStatus === 'waived' || Number(rec.amountDue) <= 0)) {
      continue;
    }
    const baseAmt = s.monthlyFee !== null && s.monthlyFee !== undefined ? Number(s.monthlyFee) : defaultFee;
    const amountDue = rec ? Number(rec.amountDue) : baseAmt;
    totalPendingAmount += amountDue;
    const lastAlert = alertMap.get(String(s._id));
    const phone = s.personalDetails?.whatsappNumber || s.guardianDetails?.contactNumber || s.personalDetails?.contactNumber || '';

    unpaid.push({
      studentId: s._id,
      serialNumber: s.serialNumber ?? i + 1,
      studentCode: s.studentId,
      fullName: s.personalDetails?.fullName || 'Student',
      currentBelt: s.currentBeltId || null,
      phone,
      feeRecordId: rec?._id || null,
      feeMonth,
      feeMonthLabel: formatFeeMonthLabel(feeMonth),
      amount: rec ? Number(rec.amount) : baseAmt,
      amountPaid: rec ? Number(rec.amountPaid) : 0,
      amountDue,
      paymentStatus: rec ? rec.paymentStatus : 'unpaid',
      dueDate: rec?.dueDate || new Date(`${feeMonth}-05T00:00:00.000Z`),
      lastAlertAt: lastAlert?.createdAt || null,
    });
  }

  return sendSuccess(res, {
    feeMonth,
    feeMonthLabel: formatFeeMonthLabel(feeMonth),
    totalActive: students.length,
    unpaidCount: unpaid.length,
    paidCount: Math.max(0, students.length - unpaid.length),
    totalPendingAmount,
    students: unpaid,
  });
});

export const previewReminder = asyncHandler(async (req, res) => {
  const fee = await FeeRecord.findById(req.body.feeRecordId).populate('studentId', 'studentId personalDetails');
  if (!fee) throw new AppError('Fee record not found.', 404);
  const settings = await getOrCreateSettings();
  const preview = renderFeeMessage(settings.reminderTemplates?.upcoming, { studentName: fee.studentId?.personalDetails?.fullName, month: formatFeeMonthLabel(fee.feeMonth), amount: fee.amountDue, dueDate: new Date(fee.dueDate).toLocaleDateString('en-IN') });
  return sendSuccess(res, { preview, channels: getChannelStatus() });
});

export const sendReminder = asyncHandler(async (req, res) => {
  const settings = await getOrCreateSettings();
  const defaultFee = Number(settings?.feeSettings?.defaultMonthlyFee ?? 1000);
  const feeRecordIds = [...(req.body.feeRecordIds?.length ? req.body.feeRecordIds : (req.body.feeRecordId ? [req.body.feeRecordId] : []))];
  const studentTargets = req.body.studentIds?.length ? req.body.studentIds : (req.body.studentId ? [req.body.studentId] : []);

  if (studentTargets.length) {
    const now = new Date();
    const feeMonth = req.body.feeMonth || `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    for (const sid of studentTargets) {
      let rec = await FeeRecord.findOne({ studentId: sid, feeMonth });
      if (!rec) {
        const student = await Student.findById(sid).select('monthlyFee');
        if (!student) continue;
        const amt = student.monthlyFee !== null && student.monthlyFee !== undefined ? Number(student.monthlyFee) : defaultFee;
        rec = await FeeRecord.create({
          studentId: sid,
          feeMonth,
          amount: amt,
          discount: 0,
          amountPaid: 0,
          amountDue: amt,
          dueDate: new Date(`${feeMonth}-05T00:00:00.000Z`),
          createdBy: req.user._id,
        });
      }
      if (rec.amountDue > 0 && !feeRecordIds.includes(String(rec._id))) {
        feeRecordIds.push(String(rec._id));
      }
    }
  }

  if (!feeRecordIds.length) throw new AppError('Select at least one unpaid student.', 400);
  const logs = [];
  for (const id of feeRecordIds) {
    logs.push(...(await dispatchFeeReminder({
      feeRecordId: id,
      channels: req.body.channels || ['in_app'],
      reminderType: req.body.reminderType || 'manual',
      customMessage: req.body.customMessage || null,
      createdBy: req.user._id,
    })));
  }
  return sendSuccess(res, logs, `Fee alert sent to ${feeRecordIds.length} student(s).`, 201);
});

export const listReminders = asyncHandler(async (_req, res) => sendSuccess(res, await FeeReminder.find().populate('studentId', 'serialNumber studentId personalDetails.fullName').populate('feeRecordId', 'feeMonth amountDue').sort({ createdAt: -1 }).limit(200), 'OK', 200, { channels: getChannelStatus() }));
export const getStudentReminders = asyncHandler(async (req, res) => sendSuccess(res, await FeeReminder.find({ studentId: req.targetStudent._id }).sort({ createdAt: -1 })));
export const triggerScheduledReminders = asyncHandler(async (_req, res) => {
  const s = await runScheduledFeeReminders();
  return sendSuccess(res, s, `Checked ${s.checked} pending fee(s); dispatched ${s.dispatched}.`);
});
