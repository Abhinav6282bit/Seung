import mongoose from 'mongoose';
const auditLogSchema = new mongoose.Schema({
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  actorRole: { type: String, default: 'system' },
  action: { type: String, required: true, index: true },
  entityType: { type: String, required: true, index: true },
  entityId: { type: String, default: '' }, summary: { type: String, default: '' },
  before: { type: mongoose.Schema.Types.Mixed, default: null }, after: { type: mongoose.Schema.Types.Mixed, default: null },
  ipAddress: { type: String, default: '' },
}, { timestamps: true });
export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
