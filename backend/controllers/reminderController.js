import { FeeReminder, FeeRecord } from '../models/index.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiHelpers.js';
import { dispatchFeeReminder, formatFeeMonthLabel, getOrCreateSettings, renderFeeMessage, runScheduledFeeReminders } from '../services/reminderService.js';
import { getChannelStatus } from '../services/notificationService.js';

export const getReminderChannelStatus = asyncHandler(async (_req, res) => {
  const settings = await getOrCreateSettings();
  return sendSuccess(res, { channels: getChannelStatus(), templates: settings.reminderTemplates, feeSettings: settings.feeSettings });
});
export const previewReminder = asyncHandler(async (req, res) => {
  const fee = await FeeRecord.findById(req.body.feeRecordId).populate('studentId', 'studentId personalDetails');
  if (!fee) throw new AppError('Fee record not found.', 404);
  const settings = await getOrCreateSettings();
  const preview = renderFeeMessage(settings.reminderTemplates?.upcoming, { studentName: fee.studentId?.personalDetails?.fullName, month: formatFeeMonthLabel(fee.feeMonth), amount: fee.amountDue, dueDate: new Date(fee.dueDate).toLocaleDateString('en-IN') });
  return sendSuccess(res, { preview, channels: getChannelStatus() });
});
export const sendReminder = asyncHandler(async (req, res) => {
  const targets = req.body.feeRecordIds?.length ? req.body.feeRecordIds : req.body.feeRecordId ? [req.body.feeRecordId] : [];
  if (!targets.length) throw new AppError('Select a fee record.', 400);
  const logs = [];
  for (const id of targets) logs.push(...(await dispatchFeeReminder({ feeRecordId: id, channels: req.body.channels, reminderType: req.body.reminderType, customMessage: req.body.customMessage, createdBy: req.user._id })));
  return sendSuccess(res, logs, `Processed ${logs.length} reminder(s).`, 201);
});
export const listReminders = asyncHandler(async (_req, res) => sendSuccess(res, await FeeReminder.find().populate('studentId', 'studentId personalDetails.fullName').populate('feeRecordId', 'feeMonth amountDue').sort({ createdAt: -1 }).limit(200), 'OK', 200, { channels: getChannelStatus() }));
export const getStudentReminders = asyncHandler(async (req, res) => sendSuccess(res, await FeeReminder.find({ studentId: req.targetStudent._id }).sort({ createdAt: -1 })));
export const triggerScheduledReminders = asyncHandler(async (_req, res) => {
  const s = await runScheduledFeeReminders();
  return sendSuccess(res, s, `Checked ${s.checked} pending fee(s); dispatched ${s.dispatched}.`);
});
