import { AuditLog } from '../models/AuditLog.js';
import { logger } from '../utils/logger.js';

/** Never throws: an audit failure must not undo or mask the action itself. */
export async function log(actorId, actorRole, action, entity, entityId, meta = {}) {
  try {
    await AuditLog.create({ actorId, actorRole, action, entity, entityId, meta });
  } catch (err) {
    logger.error('Audit write failed', { action, entity, error: err.message });
  }
}
