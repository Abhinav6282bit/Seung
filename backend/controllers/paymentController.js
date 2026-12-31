import crypto from 'crypto';
import { FeeRecord, Payment, Student, WebhookEvent } from '../models/index.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiHelpers.js';
import { getRazorpayClient, isRazorpayConfigured } from '../config/razorpay.js';
import { env } from '../config/env.js';
import { generateReceiptNumber } from '../services/idService.js';
import { cancelPendingRemindersForFee, getOrCreateSettings, sendPaymentConfirmationNotifications } from '../services/reminderService.js';
import { streamFeeReceiptPdf } from '../services/pdfService.js';
import { logAudit } from '../services/auditService.js';
import { canAccessStudent, getAccessibleStudentIdsForParent } from '../middleware/auth.js';
import { ROLES } from '../utils/constants.js';

export const recordManualPayment = asyncHandler(async (req, res) => {
  const { feeRecordId, amount, paymentMethod, transactionReference = '', upiVpa = '', paymentDate, remarks = '' } = req.body;
  const fee = await FeeRecord.findById(feeRecordId);
  if (!fee) throw new AppError('Fee record not found.', 404);
  if (amount > fee.amountDue) throw new AppError(`Amount exceeds remaining due (₹${fee.amountDue}).`, 400);
  if (paymentMethod === 'upi' && !transactionReference.trim()) throw new AppError('UPI UTR reference is required.', 400);
  const receiptNumber = await generateReceiptNumber();
  const payment = await Payment.create({
    studentId: fee.studentId, feeRecordId: fee._id, amount: Number(amount), paymentMethod,
    transactionReference: transactionReference.trim(), upiDetails: paymentMethod === 'upi' ? { vpa: upiVpa, utr: transactionReference, verifiedBy: req.user._id } : undefined,
    paymentStatus: 'confirmed', receiptNumber, paymentDate: paymentDate ? new Date(paymentDate) : new Date(), recordedBy: req.user._id, remarks,
  });
  fee.amountPaid = Number((fee.amountPaid + Number(amount)).toFixed(2)); await fee.save();
  if (fee.paymentStatus === 'paid') await cancelPendingRemindersForFee(fee._id, `Paid via ${paymentMethod.toUpperCase()} (${receiptNumber})`);
  await sendPaymentConfirmationNotifications({ payment, feeRecord: fee });
  await logAudit({ req, action: 'RECORD_PAYMENT', entityType: 'Payment', entityId: payment._id, summary: `Recorded ₹${amount} (${receiptNumber})` });
  return sendSuccess(res, { payment, feeRecord: fee }, 'Payment recorded.', 201);
});
export const listPayments = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === ROLES.STUDENT) { const s = await Student.findOne({ userId: req.user._id }); filter.studentId = s?._id || null; }
  else if (req.user.role === ROLES.PARENT) filter.studentId = { $in: await getAccessibleStudentIdsForParent(req.user._id) };
  else if (req.query.studentId) filter.studentId = req.query.studentId;
  return sendSuccess(res, await Payment.find(filter).populate('studentId', 'studentId personalDetails.fullName').populate('feeRecordId', 'feeMonth').sort({ paymentDate: -1 }).limit(300));
});
export const createRazorpayOrder = asyncHandler(async (req, res) => {
  if (!isRazorpayConfigured()) throw new AppError('Razorpay is not configured yet.', 503, 'RAZORPAY_NOT_CONFIGURED');
  const fee = await FeeRecord.findById(req.body.feeRecordId);
  if (!fee || fee.amountDue <= 0) throw new AppError('No balance due.', 400);
  const access = await canAccessStudent(req.user, fee.studentId);
  if (!access.allowed || req.user.role === ROLES.INSTRUCTOR) throw new AppError('Forbidden.', 403);
  const payAmount = req.body.amount ? Math.min(Number(req.body.amount), fee.amountDue) : fee.amountDue;
  const order = await getRazorpayClient().orders.create({ amount: Math.round(payAmount * 100), currency: 'INR', receipt: `STA-${Date.now()}` });
  const payment = await Payment.create({ studentId: fee.studentId, feeRecordId: fee._id, amount: payAmount, paymentMethod: 'razorpay', gatewayOrderId: order.id, paymentStatus: 'created', recordedBy: req.user._id });
  return sendSuccess(res, { keyId: env.RAZORPAY_KEY_ID, orderId: order.id, amount: order.amount, currency: order.currency, paymentId: payment._id });
});
export const verifyRazorpayPayment = asyncHandler(async (req, res) => {
  if (!isRazorpayConfigured()) throw new AppError('Razorpay is not configured.', 503);
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  const expected = crypto.createHmac('sha256', env.RAZORPAY_KEY_SECRET).update(`${razorpay_order_id}|${razorpay_payment_id}`).digest('hex');
  if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(String(razorpay_signature)))) throw new AppError('Invalid signature.', 400);
  const payment = await Payment.findOne({ gatewayOrderId: razorpay_order_id });
  if (!payment) throw new AppError('Order not found.', 404);
  if (payment.paymentStatus === 'confirmed') return sendSuccess(res, payment, 'Already confirmed.');
  payment.gatewayPaymentId = razorpay_payment_id; payment.transactionReference = razorpay_payment_id; payment.paymentStatus = 'confirmed'; payment.receiptNumber = await generateReceiptNumber(); await payment.save();
  const fee = await FeeRecord.findById(payment.feeRecordId);
  if (fee) { fee.amountPaid = Number((fee.amountPaid + payment.amount).toFixed(2)); await fee.save(); if (fee.paymentStatus === 'paid') await cancelPendingRemindersForFee(fee._id); await sendPaymentConfirmationNotifications({ payment, feeRecord: fee }); }
  return sendSuccess(res, { payment, feeRecord: fee }, 'Payment verified.');
});
export const handleRazorpayWebhook = asyncHandler(async (req, res) => {
  if (!env.RAZORPAY_WEBHOOK_SECRET) throw new AppError('Webhook secret not configured.', 503);
  const expected = crypto.createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET).update(req.rawBody || '').digest('hex');
  if (expected !== req.headers['x-razorpay-signature']) throw new AppError('Signature mismatch.', 400);
  const eventId = req.headers['x-razorpay-event-id'] || `${req.body?.event}-${Date.now()}`;
  if (await WebhookEvent.findOne({ eventId })) return res.json({ status: 'already_processed' });
  await WebhookEvent.create({ provider: 'razorpay', eventId, eventType: req.body?.event || '' });
  return res.json({ status: 'ok' });
});
export const downloadReceipt = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id);
  if (!payment || req.user.role === ROLES.INSTRUCTOR) throw new AppError('Forbidden.', 403);
  const access = await canAccessStudent(req.user, payment.studentId);
  if (!access.allowed) throw new AppError('Forbidden.', 403);
  streamFeeReceiptPdf(res, { payment, student: access.student, feeRecord: await FeeRecord.findById(payment.feeRecordId), settings: await getOrCreateSettings() });
});
