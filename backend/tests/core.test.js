import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.JWT_ACCESS_SECRET = 'test_access_secret_key_for_unit_tests_12345';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_key_for_unit_tests_12345';
process.env.NODE_ENV = 'test';

const { DEFAULT_BELT_LEVELS, ROLES, PRACTICE_CATEGORIES } = await import('../utils/constants.js');
const { csvEscape, normalizeDateOnly, parsePagination, toCsv } = await import('../utils/apiHelpers.js');
const { renderFeeMessage } = await import('../services/reminderService.js');
const { hashToken, signAccessToken, signRefreshToken, verifyAccessToken, verifyRefreshToken } = await import('../utils/tokens.js');
const { authorize } = await import('../middleware/auth.js');
const { createStudentSchema, markAttendanceSchema, recordPaymentSchema } = await import('../validators/schemas.js');
const { createApp } = await import('../app.js');

test('default belt levels contain exact 11 requested Taekwondo ranks in order', () => {
  assert.deepEqual(DEFAULT_BELT_LEVELS.map((b) => b.name), [
    'White Belt', 'White-1 Belt', 'Yellow Belt', 'Yellow-1 Belt',
    'Green Belt', 'Green-1 Belt', 'Blue Belt', 'Blue-1 Belt',
    'Red Belt', 'Red-1 Belt', 'Black Belt',
  ]);
  assert.equal(PRACTICE_CATEGORIES.length, 11);
});
test('JWT access and refresh token signing and verification work properly', () => {
  const mockUser = { _id: '507f1f77bcf86cd799439011', role: ROLES.ADMIN, email: 'admin@test.local' };
  assert.equal(verifyAccessToken(signAccessToken(mockUser)).role, ROLES.ADMIN);
  assert.equal(verifyRefreshToken(signRefreshToken(mockUser)).sub, mockUser._id);
  assert.notEqual(hashToken('abc'), 'abc');
});
test('renderFeeMessage substitutes placeholders cleanly', () => {
  assert.equal(renderFeeMessage('Student: [Student Name], Due: ₹[Amount]', { studentName: 'Aarav', amount: 1200 }), 'Student: Aarav, Due: ₹1200');
});
test('pagination, date normalization, and CSV escaping utilities', () => {
  assert.deepEqual(parsePagination({ page: '2', limit: '250' }), { page: 2, limit: 100, skip: 100 });
  assert.equal(normalizeDateOnly('2026-12-19T14:30:00Z').toISOString(), '2026-12-19T00:00:00.000Z');
  assert.equal(csvEscape('Hello, "World"'), '"Hello, ""World"""');
  assert.equal(toCsv([{ label: 'Name', key: 'name' }], [{ name: 'A, B' }]), 'Name\n"A, B"');
});
test('RBAC authorize middleware blocks unauthorized roles', () => {
  const mw = authorize(ROLES.ADMIN);
  let err = null; mw({ user: { role: ROLES.INSTRUCTOR } }, {}, (e) => { err = e; });
  assert.equal(err?.statusCode, 403);
  let ok = false; mw({ user: { role: ROLES.ADMIN } }, {}, (e) => { ok = !e; });
  assert.equal(ok, true);
});
test('Zod validation enforces critical payload rules', () => {
  assert.equal(createStudentSchema.safeParse({ fullName: 'A', email: 'bad' }).success, false);
  assert.equal(markAttendanceSchema.safeParse({ batchId: 'b1', sessionDate: '2026-12-19', records: [] }).success, false);
  assert.equal(recordPaymentSchema.safeParse({ feeRecordId: 'f1', amount: -10, paymentMethod: 'cash' }).success, false);
});
test('Express app responds on /api/health and protects private routes', async () => {
  const server = createApp().listen(0);
  try {
    const { port } = server.address();
    assert.equal((await fetch(`http://127.0.0.1:${port}/api/health`)).status, 200);
    assert.equal((await fetch(`http://127.0.0.1:${port}/api/dashboard/admin`)).status, 401);
  } finally { server.close(); }
});
