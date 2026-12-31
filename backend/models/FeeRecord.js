import mongoose from 'mongoose';
const feeRecordSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
  feeMonth: { type: String, required: true, trim: true, match: /^\d{4}-\d{2}$/, index: true },
  amount: { type: Number, required: true, min: 0 },
  discount: { type: Number, min: 0, default: 0 },
  discountReason: { type: String, trim: true, default: '' },
  discountApprovedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  amountPaid: { type: Number, min: 0, default: 0 },
  amountDue: { type: Number, required: true, min: 0 },
  dueDate: { type: Date, required: true, index: true },
  paymentStatus: { type: String, enum: ['pending', 'partial', 'paid', 'overdue', 'waived'], default: 'pending', index: true },
  notes: { type: String, trim: true, default: '' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
}, { timestamps: true });
feeRecordSchema.index({ studentId: 1, feeMonth: 1 }, { unique: true });
feeRecordSchema.pre('validate', function syncAmounts(next) {
  const netAmount = Math.max(0, Number(this.amount || 0) - Number(this.discount || 0));
  const paid = Math.max(0, Number(this.amountPaid || 0));
  this.amountDue = Math.max(0, Number((netAmount - paid).toFixed(2)));
  if (this.paymentStatus !== 'waived') {
    if (this.amountDue <= 0 && netAmount >= 0) this.paymentStatus = 'paid';
    else if (paid > 0) this.paymentStatus = 'partial';
    else if (this.dueDate && new Date(this.dueDate) < new Date(new Date().setUTCHours(0, 0, 0, 0))) this.paymentStatus = 'overdue';
    else this.paymentStatus = 'pending';
  }
  next();
});
export const FeeRecord = mongoose.model('FeeRecord', feeRecordSchema);
