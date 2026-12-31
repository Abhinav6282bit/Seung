import { User, Student, Parent, Instructor } from '../models/index.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiHelpers.js';
import { generateRandomToken, getAuthCookieOptions, hashToken, signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/tokens.js';
import { env } from '../config/env.js';
import { sendEmailNotification } from '../services/notificationService.js';
import { logAudit } from '../services/auditService.js';
import { ROLES } from '../utils/constants.js';

const ACCESS_MS = 15 * 60 * 1000;
const REFRESH_MS = 7 * 24 * 60 * 60 * 1000;

async function buildUserProfilePayload(user) {
  const base = user.toJSON();
  if (user.role === ROLES.STUDENT) {
    base.studentProfile = await Student.findOne({ userId: user._id }).populate('currentBeltId', 'name colour stripe order').populate('batchId', 'batchName trainingDays startTime endTime');
  } else if (user.role === ROLES.INSTRUCTOR) {
    base.instructorProfile = await Instructor.findOne({ userId: user._id })
      .populate('currentBeltId', 'name colour stripe order')
      .populate('assignedBatchIds', 'batchName trainingDays startTime endTime capacity');
  } else if (user.role === ROLES.PARENT) {
    base.parentProfile = await Parent.findOne({ userId: user._id }).populate({ path: 'linkedStudentIds', select: 'studentId personalDetails currentBeltId batchId status', populate: [{ path: 'currentBeltId', select: 'name colour stripe order' }, { path: 'batchId', select: 'batchName trainingDays startTime endTime' }] });
  }
  return base;
}

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash +refreshTokenHash');
  if (!user || !(await user.comparePassword(password))) throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  if (user.accountStatus !== 'active') throw new AppError('Account is inactive or suspended.', 403, 'ACCOUNT_INACTIVE');
  if (/^\$2[ab]\$12\$/.test(user.passwordHash || '')) {
    user.passwordHash = await User.hashPassword(password);
  }
  const accessToken = signAccessToken(user), refreshToken = signRefreshToken(user);
  user.refreshTokenHash = hashToken(refreshToken); user.lastLogin = new Date();
  const [, profile] = await Promise.all([user.save(), buildUserProfilePayload(user)]);
  res.cookie('accessToken', accessToken, getAuthCookieOptions(ACCESS_MS));
  res.cookie('refreshToken', refreshToken, getAuthCookieOptions(REFRESH_MS));
  logAudit({ actorId: user._id, actorRole: user.role, action: 'LOGIN', entityType: 'User', entityId: user._id, summary: `User logged in (${user.email})`, req }).catch(() => {});
  return sendSuccess(res, { user: profile, accessToken }, 'Login successful.');
});
export const logout = asyncHandler(async (req, res) => {
  const rawRefresh = req.cookies?.refreshToken;
  if (rawRefresh) { try { await User.findByIdAndUpdate(verifyRefreshToken(rawRefresh).sub, { $set: { refreshTokenHash: null } }); } catch {} }
  res.clearCookie('accessToken', { path: '/' }); res.clearCookie('refreshToken', { path: '/' });
  return sendSuccess(res, null, 'Logged out successfully.');
});
export const refresh = asyncHandler(async (req, res) => {
  const rawRefresh = req.cookies?.refreshToken || req.body?.refreshToken;
  if (!rawRefresh) throw new AppError('Refresh token missing.', 401, 'REFRESH_REQUIRED');
  let decoded; try { decoded = verifyRefreshToken(rawRefresh); } catch { throw new AppError('Refresh token invalid or expired.', 401, 'REFRESH_INVALID'); }
  const user = await User.findById(decoded.sub).select('+refreshTokenHash');
  if (!user || user.accountStatus !== 'active' || user.refreshTokenHash !== hashToken(rawRefresh)) throw new AppError('Session revoked.', 401, 'TOKEN_REVOKED');
  const accessToken = signAccessToken(user), nextRefresh = signRefreshToken(user);
  user.refreshTokenHash = hashToken(nextRefresh); await user.save();
  res.cookie('accessToken', accessToken, getAuthCookieOptions(ACCESS_MS));
  res.cookie('refreshToken', nextRefresh, getAuthCookieOptions(REFRESH_MS));
  return sendSuccess(res, { accessToken }, 'Session refreshed.');
});
export const forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email.toLowerCase().trim() });
  if (!user || user.accountStatus !== 'active') return sendSuccess(res, { emailConfigured: Boolean(env.SMTP_HOST && env.SMTP_USER) }, 'If an active account matches that email, reset instructions have been prepared.');
  const rawToken = generateRandomToken(32);
  user.resetPasswordTokenHash = hashToken(rawToken); user.resetPasswordExpiresAt = new Date(Date.now() + 3600000); await user.save();
  const resetUrl = `${env.FRONTEND_URL.replace(/\/$/, '')}/reset-password?token=${rawToken}`;
  const mailResult = await sendEmailNotification({ to: user.email, subject: 'Password Reset — SEUNG Taekwondo Academy', text: `Reset link (1 hour): ${resetUrl}` });
  const payload = { emailStatus: mailResult.status };
  if (!env.IS_PROD && mailResult.status !== 'sent') payload.devResetUrl = resetUrl;
  return sendSuccess(res, payload, mailResult.status === 'sent' ? 'Reset instructions sent.' : 'Reset link generated.');
});
export const resetPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ resetPasswordTokenHash: hashToken(req.body.token), resetPasswordExpiresAt: { $gt: new Date() } }).select('+passwordHash');
  if (!user) throw new AppError('Reset link is invalid or expired.', 400, 'INVALID_RESET_TOKEN');
  user.passwordHash = await User.hashPassword(req.body.newPassword);
  user.resetPasswordTokenHash = null; user.resetPasswordExpiresAt = null; user.refreshTokenHash = null; user.mustChangePassword = false;
  await user.save();
  return sendSuccess(res, null, 'Password updated successfully.');
});
export const changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!(await user.comparePassword(req.body.currentPassword))) throw new AppError('Current password is incorrect.', 400, 'WRONG_PASSWORD');
  user.passwordHash = await User.hashPassword(req.body.newPassword); user.mustChangePassword = false; user.refreshTokenHash = null; await user.save();
  await logAudit({ req, action: 'CHANGE_PASSWORD', entityType: 'User', entityId: user._id, summary: 'User changed password' });
  return sendSuccess(res, null, 'Password changed successfully. Please sign in again with your new password if prompted.');
});
export const changeEmail = asyncHandler(async (req, res) => {
  const { currentPassword, newEmail } = req.body;
  const normalized = String(newEmail || '').toLowerCase().trim();
  if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) throw new AppError('Please enter a valid email address.', 400, 'INVALID_EMAIL');
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!(await user.comparePassword(currentPassword))) throw new AppError('Current password is incorrect.', 400, 'WRONG_PASSWORD');
  if (normalized === user.email) throw new AppError('New email must be different from your current email.', 400, 'SAME_EMAIL');
  if (await User.exists({ email: normalized, _id: { $ne: user._id } })) throw new AppError('That email is already registered to another account.', 409, 'EMAIL_EXISTS');
  const previousEmail = user.email;
  user.email = normalized;
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();
  res.cookie('accessToken', accessToken, getAuthCookieOptions(ACCESS_MS));
  res.cookie('refreshToken', refreshToken, getAuthCookieOptions(REFRESH_MS));
  await logAudit({ req, action: 'CHANGE_EMAIL', entityType: 'User', entityId: user._id, summary: `Changed login email from ${previousEmail} to ${normalized}` });
  return sendSuccess(res, { user: await buildUserProfilePayload(user), accessToken }, 'Login email updated successfully.');
});
export const me = asyncHandler(async (req, res) => sendSuccess(res, { user: await buildUserProfilePayload(req.user) }, 'Profile retrieved.'));
export const updateProfile = asyncHandler(async (req, res) => {
  const allowed = {};
  if (req.body.name !== undefined) allowed.name = String(req.body.name).trim();
  if (req.body.phone !== undefined) allowed.phone = String(req.body.phone).trim();
  const user = await User.findByIdAndUpdate(req.user._id, { $set: allowed }, { new: true });
  return sendSuccess(res, { user: await buildUserProfilePayload(user) }, 'Profile updated.');
});
