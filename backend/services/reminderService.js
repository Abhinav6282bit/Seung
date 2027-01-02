import { AcademySettings, FeeRecord, FeeReminder, Parent, Student } from '../models/index.js';
import { DEFAULT_REMINDER_TEMPLATES } from '../utils/constants.js';
import { createInAppNotification, sendEmailNotification, sendSmsMessage, sendWhatsAppMessage } from './notificationService.js';

export function renderFeeMessage(template, vars = {}) {
  return (template || DEFAULT_REMINDER_TEMPLATES.upcoming)
    .replace(/\[Student Name\]/g, vars.studentName || 'Student')
    .replace(/\[Month\]/g, vars.month || '')
    .replace(/\[Amount\]/g, String(vars.amount ?? 0))
    .replace(/\[Date\]/g, vars.dueDate || '')
    .replace(/\[Receipt No\]/g, vars.receiptNumber || '');
}
export function formatFeeMonthLabel(feeMonth = '') {
  const [y, m] = String(feeMonth).split('-');
  if (!y || !m) return feeMonth;
  return new Date(Date.UTC(Number(y), Number(m) - 1, 1)).toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}
export async function getOrCreateSettings() {
  let settings = await AcademySettings.findOne({ singletonKey: 'default' });
  if (!settings) settings = await AcademySettings.create({ singletonKey: 'default' });
  return settings;
}
export async function dispatchFeeReminder({ feeRecordId, channels = ['in_app'], reminderType = 'manual', customMessage = null, createdBy = null }) {
  const fee = await FeeRecord.findById(feeRecordId).populate({ path: 'studentId', populate: { path: 'userId', select: 'name email phone' } });
  if (!fee || !fee.studentId) throw new Error('Fee record or linked student not found.');
  const student = fee.studentId;
  const settings = await getOrCreateSettings();
  const formattedDate = fee.dueDate ? new Date(fee.dueDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A';
  const message = customMessage?.trim() || renderFeeMessage(settings.reminderTemplates?.[reminderType], { studentName: student.personalDetails?.fullName || 'Student', month: formatFeeMonthLabel(fee.feeMonth), amount: fee.amountDue, dueDate: formattedDate });
  const linkedParents = await Parent.find({ linkedStudentIds: student._id }).populate('userId', 'name email phone');
  const recipients = [];
  if (settings.notificationSettings?.notifyParentsOnFees !== false) {
    for (const p of linkedParents) if (p.userId) recipients.push({ userId: p.userId._id, email: p.userId.email, phone: p.userId.phone || student.guardianDetails?.contactNumber, label: `${p.userId.name} (Parent)` });
    if (!linkedParents.length && (student.guardianDetails?.contactNumber || student.guardianDetails?.email)) recipients.push({ userId: null, email: student.guardianDetails?.email || '', phone: student.guardianDetails?.contactNumber || '', label: `${student.guardianDetails?.name || 'Parent'} (Guardian)` });
  }
  if (settings.notificationSettings?.notifyStudentsOnFees !== false && student.userId) {
    recipients.push({ userId: student.userId._id, email: student.userId.email || student.personalDetails?.email, phone: student.userId.phone || student.personalDetails?.contactNumber, label: `${student.personalDetails?.fullName || student.userId.name} (Student)` });
  }
  const results = [];
  const title = reminderType === 'overdue' ? `Overdue Fee Reminder (${formatFeeMonthLabel(fee.feeMonth)})` : `Fee Reminder (${formatFeeMonthLabel(fee.feeMonth)})`;
  for (const r of recipients) {
    for (const channel of channels) {
      // Skip non-portal guardian placeholder when sending in-app notifications
      if (channel === 'in_app' && !r.userId) continue;
      let outcome = { status: 'not_configured', detail: '' };
      if (channel === 'in_app') outcome = await createInAppNotification({ userId: r.userId, title, message, notificationType: 'fee_reminder', relatedId: fee._id });
      else if (channel === 'email') outcome = await sendEmailNotification({ to: r.email, subject: title, text: message });
      else if (channel === 'whatsapp') outcome = await sendWhatsAppMessage({ toPhone: r.phone, message });
      else if (channel === 'sms') outcome = await sendSmsMessage({ toPhone: r.phone, message });
      results.push(await FeeReminder.create({ studentId: student._id, feeRecordId: fee._id, recipientUserId: r.userId || null, recipient: r.label, channel, reminderType, message, scheduledAt: new Date(), sentAt: outcome.status === 'sent' ? new Date() : null, deliveryStatus: outcome.status, providerResponse: outcome.detail || '', createdBy }));
    }
  }
  return results;
}
export async function cancelPendingRemindersForFee(feeRecordId, reason = 'Fee paid and confirmed') {
  return FeeReminder.updateMany({ feeRecordId, deliveryStatus: { $in: ['queued'] } }, { $set: { deliveryStatus: 'cancelled', cancelledReason: reason } });
}
export async function sendPaymentConfirmationNotifications({ payment, feeRecord }) {
  const student = await Student.findById(payment.studentId).populate('userId', 'name email phone');
  if (!student) return;
  const settings = await getOrCreateSettings();
  const message = renderFeeMessage(settings.reminderTemplates?.confirmation, { studentName: student.personalDetails?.fullName || 'Student', month: formatFeeMonthLabel(feeRecord.feeMonth), amount: payment.amount, receiptNumber: payment.receiptNumber || '' });
  const parents = await Parent.find({ linkedStudentIds: student._id }).populate('userId', '_id');
  const notifyUsers = new Set();
  if (student.userId?._id) notifyUsers.add(String(student.userId._id));
  for (const p of parents) if (p.userId?._id) notifyUsers.add(String(p.userId._id));
  for (const uid of notifyUsers) await createInAppNotification({ userId: uid, title: `Payment Confirmed — ₹${payment.amount}`, message, notificationType: 'payment_confirmed', relatedId: payment._id });
}
export async function runScheduledFeeReminders() {
  const settings = await getOrCreateSettings();
  const daysBefore = settings.feeSettings?.reminderDaysBefore ?? 3;
  const overdueInterval = settings.feeSettings?.overdueReminderIntervalDays ?? 5;
  const now = new Date();
  const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const pendingFees = await FeeRecord.find({ paymentStatus: { $in: ['pending', 'partial', 'overdue'] }, amountDue: { $gt: 0 } });
  let dispatched = 0;
  for (const fee of pendingFees) {
    const due = new Date(fee.dueDate);
    const diffDays = Math.round((new Date(Date.UTC(due.getUTCFullYear(), due.getUTCMonth(), due.getUTCDate())) - todayUtc) / 86400000);
    let reminderType = null;
    if (diffDays === daysBefore && daysBefore > 0) reminderType = 'upcoming';
    else if (diffDays === 0) reminderType = 'due';
    else if (diffDays < 0 && Math.abs(diffDays) % overdueInterval === 0) { reminderType = 'overdue'; if (fee.paymentStatus === 'pending') { fee.paymentStatus = 'overdue'; await fee.save(); } }
    if (!reminderType) continue;
    if (await FeeReminder.exists({ feeRecordId: fee._id, reminderType, createdAt: { $gte: todayUtc }, deliveryStatus: { $in: ['sent', 'not_configured'] } })) continue;
    const channels = ['in_app'];
    if (settings.notificationSettings?.enableEmail) channels.push('email');
    if (settings.notificationSettings?.enableWhatsApp) channels.push('whatsapp');
    if (settings.notificationSettings?.enableSms) channels.push('sms');
    await dispatchFeeReminder({ feeRecordId: fee._id, channels, reminderType });
    dispatched += 1;
  }
  return { checked: pendingFees.length, dispatched };
}
