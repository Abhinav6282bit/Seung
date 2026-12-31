import { AuditLog } from '../models/index.js';
export async function logAudit({ req = null, actorId = null, actorRole = 'system', action, entityType, entityId = '', summary = '', before = null, after = null }) {
  try {
    await AuditLog.create({
      actorId: actorId || req?.user?._id || null, actorRole: req?.user?.role || actorRole,
      action, entityType, entityId: String(entityId || ''), summary, before, after,
      ipAddress: req?.ip || req?.headers?.['x-forwarded-for'] || '',
    });
  } catch (err) { console.error('[AUDIT_LOG_ERROR]', err.message); }
}
