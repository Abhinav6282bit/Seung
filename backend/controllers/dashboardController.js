import { Student, Instructor, Attendance, FeeRecord, Payment, BeltExamination, BeltLevel, Competition, Announcement, AuditLog, Batch, PracticeProgress, Certificate, Medal, Parent, Notification, WorkoutPlan } from '../models/index.js';
import { asyncHandler, normalizeDateOnly, sendSuccess } from '../utils/apiHelpers.js';
import { getInstructorForUser } from '../middleware/auth.js';

export const getAdminDashboard = asyncHandler(async (_req, res) => {
  const now = new Date(), todayUtc = normalizeDateOnly(now);
  const currentMonth = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const sixMonthsAgo = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));
  const todayDayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][now.getDay()];

  const dayOfWeek = now.getUTCDay(); // 0=Sun..6=Sat
  const daysSinceMonday = (dayOfWeek + 6) % 7;
  const weekStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - daysSinceMonday));
  const weekEnd = new Date(Date.UTC(weekStart.getUTCFullYear(), weekStart.getUTCMonth(), weekStart.getUTCDate() + 6, 23, 59, 59, 999));

  const [studentCountsAgg, totalInstructors, pendingAgg, upcomingExams, currentMonthFeePayments, recentActivities, feeTrend, attWeekAgg, dailyWorkoutPlans] = await Promise.all([
    Student.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Instructor.countDocuments({ status: 'active' }),
    FeeRecord.aggregate([{ $match: { paymentStatus: { $in: ['pending', 'partial', 'overdue'] } } }, { $group: { _id: null, total: { $sum: '$amountDue' }, count: { $sum: 1 } } }]),
    BeltExamination.find({ status: 'scheduled', examinationDate: { $gte: todayUtc } }).sort({ examinationDate: 1 }).limit(5).lean(),
    FeeRecord.find({ feeMonth: currentMonth, amountPaid: { $gt: 0 } })
      .populate('studentId', 'serialNumber studentId personalDetails.fullName')
      .sort({ updatedAt: -1 })
      .limit(20)
      .lean(),
    AuditLog.find().populate('actorId', 'name role').sort({ createdAt: -1 }).limit(8).lean(),
    Payment.aggregate([{ $match: { paymentStatus: 'confirmed', paymentDate: { $gte: sixMonthsAgo } } }, { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$paymentDate' } }, amount: { $sum: '$amount' } } }, { $sort: { _id: 1 } }]),
    Attendance.aggregate([
      { $match: { sessionDate: { $gte: weekStart, $lte: weekEnd } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$sessionDate' } },
          present: { $sum: { $cond: [{ $in: ['$status', ['present', 'late']] }, 1, 0] } },
          absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
          total: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    WorkoutPlan.find({ planDate: todayUtc }).populate('createdBy', 'name role').sort({ createdAt: -1 }).limit(6).lean(),
  ]);
  let totalStudents = 0;
  let activeStudents = 0;
  let inactiveStudents = 0;
  for (const row of studentCountsAgg) {
    totalStudents += row.count;
    if (row._id === 'active') activeStudents += row.count;
    else inactiveStudents += row.count;
  }
  const todayKey = todayUtc.toISOString().slice(0, 10);
  const attMap = new Map(attWeekAgg.map((d) => [d._id, d]));
  const todayAtt = attMap.get(todayKey);
  const todayPresent = todayAtt?.present || 0;
  const todayTotal = todayAtt?.total || 0;
  const monthlyCollectionTotal = currentMonthFeePayments.reduce((sum, f) => sum + (f.amountPaid || 0), 0);
  const recentPayments = currentMonthFeePayments.map((f) => ({
    _id: f._id,
    studentId: f.studentId,
    amount: f.amountPaid,
    amountDue: f.amountDue,
    paymentStatus: f.paymentStatus,
    feeMonth: f.feeMonth,
    updatedAt: f.updatedAt,
  }));
  const shortDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const weeklyAttendance = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.UTC(weekStart.getUTCFullYear(), weekStart.getUTCMonth(), weekStart.getUTCDate() + i));
    const dateKey = d.toISOString().slice(0, 10);
    const rec = attMap.get(dateKey);
    const present = rec?.present || 0;
    const absent = rec?.absent || 0;
    const total = rec?.total || 0;
    return {
      date: dateKey,
      day: `${shortDays[d.getUTCDay()]} ${d.getUTCDate()}`,
      present,
      absent,
      total,
      percentage: total > 0 ? Math.round((present / total) * 100) : 0,
    };
  });
  return sendSuccess(res, {
    stats: {
      totalStudents, activeStudents, inactiveStudents, totalInstructors,
      todayAttendance: { present: todayPresent, total: todayTotal, percentage: todayTotal ? Math.round((todayPresent / todayTotal) * 100) : 0 },
      monthlyFeeCollection: monthlyCollectionTotal, currentMonth,
      pendingFees: { amount: pendingAgg[0]?.total || 0, count: pendingAgg[0]?.count || 0 },
      upcomingBeltExams: upcomingExams.length,
    },
    charts: {
      monthlyCollection: feeTrend.map((d) => ({ month: d._id, amount: d.amount })),
      attendanceTrends: weeklyAttendance,
      weeklyAttendance,
      studentGrowth: [],
      beltDistribution: [],
    },
    upcomingExams, upcomingCompetitions: [], recentPayments, dailyWorkoutPlans, recentActivities, todayBatches: [],
    pendingTasks: [],
  });
});

export const getInstructorDashboard = asyncHandler(async (req, res) => {
  const instructor = await getInstructorForUser(req.user._id);
  const todayUtc = normalizeDateOnly(new Date());
  const [assignedStudents, todayMarked, upcomingExams, recentPractice, announcements, dailyWorkoutPlans] = await Promise.all([
    Student.countDocuments({ status: 'active' }),
    Attendance.countDocuments({ sessionDate: todayUtc }),
    BeltExamination.find({ status: 'scheduled' }).sort({ examinationDate: 1 }).limit(5),
    PracticeProgress.find({ recordedBy: req.user._id }).populate('studentId', 'studentId personalDetails.fullName').sort({ trainingDate: -1 }).limit(8),
    Announcement.find({ status: 'published', targetAudience: { $in: ['all', 'instructor'] } }).sort({ publishedAt: -1 }).limit(5),
    WorkoutPlan.find({ planDate: todayUtc }).populate('createdBy', 'name role').sort({ createdAt: -1 }).limit(6),
  ]);
  return sendSuccess(res, { instructor, stats: { assignedStudents, todayAttendanceMarked: todayMarked, upcomingExams: upcomingExams.length }, upcomingExams, recentPractice, announcements, dailyWorkoutPlans });
});

export const getStudentDashboard = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ userId: req.user._id }).populate('currentBeltId', 'name colour stripe order').populate('batchId', 'batchName trainingDays startTime endTime roomOrMat').populate({ path: 'instructorId', populate: { path: 'userId', select: 'name' } });
  if (!student) return sendSuccess(res, { student: null });
  const [totalAtt, presentAtt, feeRecords, practiceRecords, certificates, medals, upcomingExams, announcements] = await Promise.all([
    Attendance.countDocuments({ studentId: student._id }),
    Attendance.countDocuments({ studentId: student._id, status: { $in: ['present', 'late'] } }),
    FeeRecord.find({ studentId: student._id }).sort({ feeMonth: -1 }).limit(6),
    PracticeProgress.find({ studentId: student._id }).sort({ trainingDate: -1 }).limit(10),
    Certificate.find({ studentId: student._id, status: 'active' }),
    Medal.find({ studentId: student._id }),
    BeltExamination.find({ status: 'scheduled', studentIds: student._id }),
    Announcement.find({ status: 'published', targetAudience: { $in: ['all', 'student'] } }).sort({ publishedAt: -1 }).limit(5),
  ]);
  return sendSuccess(res, { student, attendance: { totalClasses: totalAtt, presentClasses: presentAtt, percentage: totalAtt ? Math.round((presentAtt / totalAtt) * 100) : 0 }, fees: { pendingAmount: feeRecords.reduce((s, f) => s + (f.amountDue || 0), 0), recent: feeRecords }, practiceRecords, certificatesCount: certificates.length, medalsCount: medals.length, upcomingExams, announcements });
});

export const getParentDashboard = asyncHandler(async (req, res) => {
  const parent = await Parent.findOne({ userId: req.user._id }).populate({ path: 'linkedStudentIds', populate: [{ path: 'currentBeltId', select: 'name colour stripe' }, { path: 'batchId', select: 'batchName trainingDays startTime endTime' }] });
  const children = [];
  for (const child of (parent?.linkedStudentIds || [])) {
    const [totalAtt, presentAtt, pendingAgg, medalsCount, certsCount] = await Promise.all([
      Attendance.countDocuments({ studentId: child._id }),
      Attendance.countDocuments({ studentId: child._id, status: { $in: ['present', 'late'] } }),
      FeeRecord.aggregate([{ $match: { studentId: child._id, paymentStatus: { $in: ['pending', 'partial', 'overdue'] } } }, { $group: { _id: null, total: { $sum: '$amountDue' } } }]),
      Medal.countDocuments({ studentId: child._id }), Certificate.countDocuments({ studentId: child._id, status: 'active' }),
    ]);
    children.push({ student: child, attendance: { totalClasses: totalAtt, presentClasses: presentAtt, percentage: totalAtt ? Math.round((presentAtt / totalAtt) * 100) : 0 }, pendingFees: { amount: pendingAgg[0]?.total || 0 }, medalsCount, certsCount });
  }
  const [announcements, notifications] = await Promise.all([
    Announcement.find({ status: 'published', targetAudience: { $in: ['all', 'parent'] } }).sort({ publishedAt: -1 }).limit(5),
    Notification.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(10),
  ]);
  return sendSuccess(res, { children, announcements, notifications });
});
