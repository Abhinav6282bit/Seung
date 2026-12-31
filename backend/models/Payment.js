import mongoose from 'mongoose';
const paymentSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
  feeRecordId: { type: mongoose.Schema.Types.ObjectId, ref: 'FeeRecord', required: true, index: true },
  amount: { type: Number, required: true, min: 1 },
  currency: { type: String, default: 'INR' },
  paymentMethod: { type: String, enum: ['cash', 'upi', 'razorpay'], required: true, index: true },
  transactionReference: { type: String, trim: true, default: '' },
  upiDetails: { vpa: { type: String, trim: true, default: '' }, utr: { type: String, trim: true, default: '' }, verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null } },
  gatewayOrderId: { type: String, trim: true, default: null, index: true, sparse: true },
  gatewayPaymentId: { type: String, trim: true, default: null, unique: true, sparse: true },
  gatewaySignature: { type: String, trim: true, default: '', select: false },
  paymentStatus: { type: String, enum: ['created', 'pending', 'confirmed', 'failed', 'refunded'], default: 'confirmed', index: true },
  receiptNumber: { type: String, unique: true, sparse: true, trim: true, index: true },
  paymentDate: { type: Date, default: Date.now, index: true },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  remarks: { type: String, trim: true, default: '' },
}, { timestamps: true });
paymentSchema.index({ feeRecordId: 1, paymentMethod: 1, transactionReference: 1 }, { unique: true, partialFilterExpression: { transactionReference: { $exists: true, $ne: '' }, paymentMethod: 'upi' } });
export const Payment = mongoose.model('Payment', paymentSchema);
