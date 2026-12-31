import { FeeRecord, Payment, Student } from '../models/index.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiHelpers.js';
import { getOrCreateSettings } from '../services/reminderService.js';
import { logAudit } from '../services/auditService.js';

const MONTH_KEYS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];

export const createFeeRecord = asyncHandler(async (req, res) => {
  const { studentId, batchId, generateForAllActive, feeMonth, amount, discount = 0, discountReason = '', dueDate, notes = '' } = req.body;
  const defaultFee = (await getOrCreateSettings()).feeSettings?.defaultMonthlyFee ?? 1000;
  let targets = [];
  if (generateForAllActive) targets = await Student.find({ status: 'active' });
  else if (batchId) targets = await Student.find({ batchId, status: 'active' });
  else if (studentId) { const s = await Student.findById(studentId); if (!s) throw new AppError('Student not found.', 404); targets = [s]; }
  const created = [];
  for (const student of targets) {
    if (await FeeRecord.exists({ studentId: student._id, feeMonth })) continue;
    const amt = amount !== undefined ? Number(amount) : student.monthlyFee ?? defaultFee;
    created.push(await FeeRecord.create({ studentId: student._id, feeMonth, amount: amt, discount: targets.length === 1 ? Number(discount) : 0, discountReason, amountPaid: 0, amountDue: Math.max(0, amt - (targets.length === 1 ? Number(discount) : 0)), dueDate: new Date(dueDate), notes, createdBy: req.user._id }));
  }
  if (!created.length) throw new AppError(`Fee record(s) already exist for ${feeMonth}.`, 409, 'DUPLICATE_FEE');
  return sendSuccess(res, { createdCount: created.length, records: created }, `Created ${created.length} fee record(s).`, 201);
});
export const listFeeRecords = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.feeMonth) filter.feeMonth = req.query.feeMonth;
  if (req.query.paymentStatus) filter.paymentStatus = req.query.paymentStatus;
  const records = await FeeRecord.find(filter).populate({ path: 'studentId', select: 'studentId personalDetails.fullName guardianDetails batchId', populate: { path: 'batchId', select: 'batchName' } }).sort({ feeMonth: -1, dueDate: 1 });
  const totals = records.reduce((a, r) => ({ totalBilled: a.totalBilled + Math.max(0, r.amount - (r.discount || 0)), totalCollected: a.totalCollected + (r.amountPaid || 0), totalDue: a.totalDue + (r.amountDue || 0) }), { totalBilled: 0, totalCollected: 0, totalDue: 0 });
  return sendSuccess(res, records, 'Fee records retrieved.', 200, { totals });
});
export const getStudentFees = asyncHandler(async (req, res) => {
  const records = await FeeRecord.find({ studentId: req.targetStudent._id }).sort({ feeMonth: -1 });
  return sendSuccess(res, { summary: records.reduce((a, r) => ({ totalPaid: a.totalPaid + r.amountPaid, totalDue: a.totalDue + r.amountDue }), { totalPaid: 0, totalDue: 0 }), records });
});
export const updateFeeRecord = asyncHandler(async (req, res) => {
  const fee = await FeeRecord.findById(req.params.id);
  if (!fee) throw new AppError('Fee record not found.', 404);
  Object.assign(fee, req.body); await fee.save();
  return sendSuccess(res, fee, 'Fee record updated.');
});

export const getFeesSheet = asyncHandler(async (req, res) => {
  const rawYear = Number(req.query.year || new Date().getUTCFullYear());
  if (!Number.isInteger(rawYear) || rawYear < 2000 || rawYear > 2100) {
    throw new AppError('Invalid year parameter.', 400, 'INVALID_YEAR');
  }
  const year = String(rawYear);
  const settings = await getOrCreateSettings();
  const defaultFee = Number(settings?.feeSettings?.defaultMonthlyFee ?? 1000);

  const [students, feeRecords] = await Promise.all([
    Student.find({ status: 'active' })
      .populate('currentBeltId', 'name colour stripe order')
      .sort({ serialNumber: 1, createdAt: 1 }),
    FeeRecord.find({ feeMonth: { $regex: `^${year}-` } }),
  ]);

  const recordMap = new Map();
  for (const r of feeRecords) {
    recordMap.set(`${r.studentId}_${r.feeMonth}`, r);
  }

  const monthTotals = Object.fromEntries(MONTH_KEYS.map((m) => [m, { paidCount: 0, collected: 0, dueCount: 0, dueAmount: 0 }]));
  let totalCollected = 0;
  let totalPending = 0;
  let totalPaidCells = 0;

  const rows = students.map((s, idx) => {
    const months = {};
    let paidMonthsCount = 0;
    let studentPaid = 0;
    let studentDue = 0;
    const studentDefaultAmt = s.monthlyFee !== null && s.monthlyFee !== undefined ? Number(s.monthlyFee) : defaultFee;

    for (const m of MONTH_KEYS) {
      const feeMonth = `${year}-${m}`;
      const rec = recordMap.get(`${s._id}_${feeMonth}`);
      if (rec) {
        const cell = {
          _id: rec._id,
          feeMonth: rec.feeMonth,
          amount: rec.amount,
          discount: rec.discount || 0,
          amountPaid: rec.amountPaid || 0,
          amountDue: rec.amountDue || 0,
          paymentStatus: rec.paymentStatus,
          notes: rec.notes || '',
        };
        months[m] = cell;
        studentPaid += cell.amountPaid;
        studentDue += cell.amountDue;
        monthTotals[m].collected += cell.amountPaid;
        monthTotals[m].dueAmount += cell.amountDue;
        if (cell.paymentStatus === 'paid') {
          paidMonthsCount += 1;
          monthTotals[m].paidCount += 1;
          totalPaidCells += 1;
        } else if (cell.amountDue > 0) {
          monthTotals[m].dueCount += 1;
        }
      } else {
        months[m] = null;
      }
    }

    totalCollected += studentPaid;
    totalPending += studentDue;

    return {
      student: {
        _id: s._id,
        serialNumber: s.serialNumber ?? idx + 1,
        studentId: s.studentId,
        fullName: s.personalDetails?.fullName || 'Unnamed',
        profilePhotoUrl: s.personalDetails?.profilePhotoUrl || '',
        currentBelt: s.currentBeltId || null,
        monthlyFee: studentDefaultAmt,
      },
      months,
      paidMonthsCount,
      totalPaid: studentPaid,
      totalDue: studentDue,
    };
  });

  return sendSuccess(res, {
    year: rawYear,
    defaultFee,
    monthTotals,
    overall: {
      totalStudents: rows.length,
      totalCollected,
      totalPending,
      totalPaidCells,
    },
    rows,
  });
});

export const upsertFeeSheetCell = asyncHandler(async (req, res) => {
  const { studentId, feeMonth, paymentStatus, amount, amountPaid, notes = '' } = req.body || {};
  if (!studentId || !feeMonth || !/^\d{4}-\d{2}$/.test(feeMonth)) {
    throw new AppError('Valid studentId and feeMonth (YYYY-MM) are required.', 400, 'INVALID_INPUT');
  }
  const allowed = ['paid', 'pending', 'partial', 'clear'];
  if (!allowed.includes(paymentStatus)) {
    throw new AppError('paymentStatus must be paid, pending, partial, or clear.', 400, 'INVALID_STATUS');
  }

  const student = await Student.findById(studentId);
  if (!student) throw new AppError('Student not found.', 404, 'STUDENT_NOT_FOUND');

  let fee = await FeeRecord.findOne({ studentId, feeMonth });

  if (paymentStatus === 'clear') {
    if (!fee) return sendSuccess(res, { cleared: true, cell: null }, 'Cell is already empty.');
    const linkedPayment = await Payment.exists({ feeRecordId: fee._id });
    if (linkedPayment) {
      throw new AppError('Cannot clear a month that has an official payment receipt linked to it.', 409, 'HAS_PAYMENT_RECEIPT');
    }
    await FeeRecord.deleteOne({ _id: fee._id });
    await logAudit({
      req,
      action: 'CLEAR_FEE_SHEET_CELL',
      entityType: 'FeeRecord',
      entityId: fee._id,
      summary: `Cleared ${feeMonth} fee entry for ${student.personalDetails?.fullName || studentId}`,
    });
    return sendSuccess(res, { cleared: true, cell: null }, `${feeMonth} fee entry cleared.`);
  }

  const settings = await getOrCreateSettings();
  const defaultFee = Number(settings?.feeSettings?.defaultMonthlyFee ?? 1000);
  const resolvedAmount = amount !== undefined && amount !== '' && amount !== null
    ? Math.max(0, Number(amount))
    : (fee ? Number(fee.amount) : Number(student.monthlyFee ?? defaultFee));

  if (!fee) {
    fee = new FeeRecord({
      studentId,
      feeMonth,
      amount: resolvedAmount,
      discount: 0,
      amountPaid: 0,
      amountDue: resolvedAmount,
      dueDate: new Date(`${feeMonth}-05T00:00:00.000Z`),
      notes: notes || '',
      createdBy: req.user._id,
    });
  } else {
    fee.amount = resolvedAmount;
    if (notes !== undefined) fee.notes = notes;
  }

  const netAmount = Math.max(0, Number(fee.amount) - Number(fee.discount || 0));
  if (paymentStatus === 'paid') {
    fee.amountPaid = netAmount;
    fee.amountDue = 0;
    fee.paymentStatus = 'paid';
  } else if (paymentStatus === 'pending') {
    fee.amountPaid = 0;
    fee.amountDue = netAmount;
    fee.paymentStatus = 'pending';
  } else if (paymentStatus === 'partial') {
    const partialAmt = Math.min(netAmount, Math.max(0, Number(amountPaid ?? 0)));
    fee.amountPaid = partialAmt;
    fee.amountDue = Math.max(0, Number((netAmount - partialAmt).toFixed(2)));
    fee.paymentStatus = partialAmt <= 0 ? 'pending' : (fee.amountDue <= 0 ? 'paid' : 'partial');
  }

  await fee.save();
  await logAudit({
    req,
    action: 'UPDATE_FEE_SHEET_CELL',
    entityType: 'FeeRecord',
    entityId: fee._id,
    summary: `Set ${feeMonth} fee for ${student.personalDetails?.fullName || studentId} to ${fee.paymentStatus} (Paid ₹${fee.amountPaid})`,
  });

  return sendSuccess(res, {
    cell: {
      _id: fee._id,
      feeMonth: fee.feeMonth,
      amount: fee.amount,
      discount: fee.discount || 0,
      amountPaid: fee.amountPaid || 0,
      amountDue: fee.amountDue || 0,
      paymentStatus: fee.paymentStatus,
      notes: fee.notes || '',
    },
  }, `Updated ${feeMonth} to ${fee.paymentStatus}.`);
});
