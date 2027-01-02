import { Attendance, Notification, Parent, Student, User } from '../models/index.js';
import { ROLES } from '../utils/constants.js';
import { createInAppNotification } from './notificationService.js';

function formatShortDate(dateVal) {
  return new Date(dateVal).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/**
 * Checks if a student's 2 most recent attendance entries are both "absent".
 * If so, sends deduplicated in-app + background Web Push alerts to:
 *   - the Student (if linked portal account exists)
 *   - any Linked Parents
 *   - all active Admins & Coaches/Instructors
 */
export async function checkAndSendConsecutiveAbsentAlert({ studentId }) {
  if (!studentId) return { triggered: false };

  const latest = await Attendance.find({ studentId })
    .sort({ sessionDate: -1 })
    .limit(2)
    .select('sessionDate status')
    .lean();

  if (latest.length < 2) return { triggered: false };
  if (latest[0].status !== 'absent' || latest[1].status !== 'absent') return { triggered: false };

  const student = await Student.findById(studentId)
    .select('serialNumber studentId userId personalDetails.fullName')
    .lean();
  if (!student) return { triggered: false };

  const latestDateIso = new Date(latest[0].sessionDate).toISOString().slice(0, 10);
  const dedupeKey = `absent2_${student._id}_${latestDateIso}`;
  const d1 = formatShortDate(latest[1].sessionDate);
  const d2 = formatShortDate(latest[0].sessionDate);
  const studentName = student.personalDetails?.fullName || 'Student';
  const attTag = student.serialNumber ? ` (#${student.serialNumber})` : '';

  const [parents, staffUsers] = await Promise.all([
    Parent.find({ linkedStudentIds: student._id }).select('userId').lean(),
    User.find({ role: { $in: [ROLES.ADMIN, ROLES.INSTRUCTOR] }, accountStatus: 'active' }).select('_id role').lean(),
  ]);

  let sentCount = 0;

  const sendIfNew = async ({ userId, title, message, targetUrl }) => {
    if (!userId) return;
    const alreadySent = await Notification.exists({
      userId,
      notificationType: 'attendance',
      relatedId: dedupeKey,
    });
    if (alreadySent) return;
    await createInAppNotification({
      userId,
      title,
      message,
      notificationType: 'attendance',
      relatedId: dedupeKey,
      targetUrl,
    });
    sentCount += 1;
  };

  // Notify Student
  if (student.userId) {
    await sendIfNew({
      userId: student.userId,
      title: '2-Day Absent Alert',
      message: `Hi ${studentName},\n\nYou have been marked absent for 2 consecutive Taekwondo classes (${d1} & ${d2}).\n\nPlease inform your coach if you need leave and try not to miss the next session.\n\n— SEUNG Taekwondo Academy`,
      targetUrl: '/student/attendance',
    });
  }

  // Notify Linked Parents
  for (const p of parents) {
    await sendIfNew({
      userId: p.userId,
      title: `Absent Alert: ${studentName}`,
      message: `Dear Parent,\n\n${studentName}${attTag} has been absent for 2 consecutive Taekwondo classes (${d1} & ${d2}).\n\nKindly inform SEUNG Taekwondo Academy if there is any issue and ensure regular attendance.\n\nThank you,\nSEUNG Taekwondo Academy`,
      targetUrl: '/parent/attendance',
    });
  }

  // Notify Admins & Coaches / Instructors
  for (const staff of staffUsers) {
    await sendIfNew({
      userId: staff._id,
      title: `2-Day Absent Alert — ${studentName}`,
      message: `${studentName}${attTag} has been marked absent for 2 consecutive classes (${d1} & ${d2}). Please follow up with the student/parent.`,
      targetUrl: staff.role === ROLES.ADMIN ? '/admin/view-attendance' : '/instructor/view-attendance',
    });
  }

  return { triggered: true, studentName, sentCount, dates: [d1, d2] };
}
