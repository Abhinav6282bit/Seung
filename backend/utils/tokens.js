import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { env } from '../config/env.js';

export function signAccessToken(user) {
  return jwt.sign({ sub: String(user._id), role: user.role, email: user.email }, env.JWT_ACCESS_SECRET, { expiresIn: env.JWT_ACCESS_EXPIRES_IN });
}
export function signRefreshToken(user) {
  return jwt.sign({ sub: String(user._id), role: user.role, type: 'refresh' }, env.JWT_REFRESH_SECRET, { expiresIn: env.JWT_REFRESH_EXPIRES_IN });
}
export function verifyAccessToken(token) { return jwt.verify(token, env.JWT_ACCESS_SECRET); }
export function verifyRefreshToken(token) { return jwt.verify(token, env.JWT_REFRESH_SECRET); }
export function hashToken(rawToken) { return crypto.createHash('sha256').update(String(rawToken)).digest('hex'); }
export function generateRandomToken(bytes = 32) { return crypto.randomBytes(bytes).toString('hex'); }
export function generateTempPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#$';
  const buf = crypto.randomBytes(12);
  let out = '';
  for (let i = 0; i < buf.length; i += 1) out += chars[buf[i] % chars.length];
  return out;
}
export function getAuthCookieOptions(maxAgeMs) {
  return { httpOnly: true, secure: env.COOKIE_SECURE, sameSite: env.COOKIE_SAME_SITE, maxAge: maxAgeMs, path: '/' };
}
