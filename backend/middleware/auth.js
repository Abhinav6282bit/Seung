import { User, Student, Parent, Instructor } from '../models/index.js';
import { AppError, asyncHandler } from '../utils/apiHelpers.js';
import { verifyAccessToken } from '../utils/tokens.js';
import { ROLES } from '../utils/constants.js';

export const authenticate = asyncHandler(async (req, _res, next) => {
  let token = null;
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) token = authHeader.slice(7).trim();
  else if (req.cookies?.accessToken) token = req.cookies.accessToken;
  if (!token) throw new AppError('Authentication required. Please log in.', 401, 'AUTH_REQUIRED');
  let decoded;
  try { decoded = verifyAccessToken(token); } catch (err) {
    throw new AppError('Session token is invalid or expired.', 401, err.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN');
  }
  const user = await User.findById(decoded.sub);
  if (!user) throw new AppError('User account no longer exists.', 401, 'USER_NOT_FOUND');
  if (user.accountStatus !== 'active') throw new AppError('Your account is inactive or suspended.', 403, 'ACCOUNT_INACTIVE');
  req.user = user;
  next();
});

export function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) return next(new AppError('Authentication required.', 401, 'AUTH_REQUIRED'));
    if (!allowedRoles.includes(req.user.role)) return next(new AppError('You do not have permission to perform this action.', 403, 'FORBIDDEN'));
    return next();
  };
}

export async function canAccessStudent(user, studentId) {
  if (!user || !studentId) return { allowed: false, student: null };
  const student = await Student.findById(studentId);
  if (!student) return { allowed: false, student: null, notFound: true };
  if (user.role === ROLES.ADMIN) return { allowed: true, student };
  if (user.role === ROLES.STUDENT) return { allowed: String(student.userId) === String(user._id), student };
  if (user.role === ROLES.PARENT) {
    const parent = await Parent.findOne({ userId: user._id });
    if (!parent) return { allowed: false, student };
    return { allowed: parent.linkedStudentIds.some((id) => String(id) === String(student._id)), student };
  }
  if (user.role === ROLES.INSTRUCTOR) {
    const instructor = await Instructor.findOne({ userId: user._id });
    return { allowed: Boolean(instructor), student, instructor };
  }
  return { allowed: false, student };
}

export function requireStudentAccess(paramName = 'studentId') {
  return asyncHandler(async (req, _res, next) => {
    const studentId = req.params[paramName] || req.body?.studentId || req.query?.studentId;
    if (!studentId) throw new AppError('Student identifier is required.', 400, 'STUDENT_ID_REQUIRED');
    const result = await canAccessStudent(req.user, studentId);
    if (result.notFound) throw new AppError('Student not found.', 404, 'STUDENT_NOT_FOUND');
    if (!result.allowed) throw new AppError('Access denied for this student record.', 403, 'FORBIDDEN_STUDENT');
    req.targetStudent = result.student;
    next();
  });
}

export async function getInstructorForUser(userId) { return Instructor.findOne({ userId }); }
export async function getAccessibleStudentIdsForParent(userId) {
  const parent = await Parent.findOne({ userId });
  return parent ? parent.linkedStudentIds : [];
}
