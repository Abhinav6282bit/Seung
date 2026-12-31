import { Student, Payment, Certificate } from '../models/index.js';
export async function generateNextSerialNumber() {
  const last = await Student.findOne({ serialNumber: { $ne: null } }).sort({ serialNumber: -1 }).select('serialNumber').lean();
  return (last?.serialNumber || 0) + 1;
}
export async function generateStudentId() {
  const prefix = `STA-${new Date().getUTCFullYear()}-`;
  const last = await Student.findOne({ studentId: new RegExp(`^${prefix}`) }).sort({ studentId: -1 }).select('studentId').lean();
  const seq = last?.studentId ? (parseInt(last.studentId.slice(prefix.length), 10) || 0) + 1 : 1;
  return `${prefix}${String(seq).padStart(4, '0')}`;
}
export async function generateReceiptNumber() {
  const now = new Date();
  const prefix = `STA-RCP-${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, '0')}-`;
  const last = await Payment.findOne({ receiptNumber: new RegExp(`^${prefix}`) }).sort({ receiptNumber: -1 }).select('receiptNumber').lean();
  const seq = last?.receiptNumber ? (parseInt(last.receiptNumber.slice(prefix.length), 10) || 0) + 1 : 1;
  return `${prefix}${String(seq).padStart(4, '0')}`;
}
export async function generateCertificateNumber() {
  const prefix = `STA-CERT-${new Date().getUTCFullYear()}-`;
  const last = await Certificate.findOne({ certificateNumber: new RegExp(`^${prefix}`) }).sort({ certificateNumber: -1 }).select('certificateNumber').lean();
  const seq = last?.certificateNumber ? (parseInt(last.certificateNumber.slice(prefix.length), 10) || 0) + 1 : 1;
  return `${prefix}${String(seq).padStart(4, '0')}`;
}
