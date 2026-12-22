import { Router } from 'express';
import * as c from '../controllers/hardware.controller.js';
import { qrToken } from '../controllers/user.controller.js';
import * as s from '../validators/schemas.js';
import { validate } from '../middleware/validate.js';
import { requireRole } from '../middleware/auth.js';
import { deviceAuth, matchDevice } from '../middleware/deviceAuth.js';
import { deviceFailureLimiter, readerLimiter } from '../middleware/rateLimit.js';

const device = [deviceFailureLimiter, deviceAuth, readerLimiter];
const route = (schema, handler) => [...device, validate({ body: schema }), matchDevice, handler];

export const hardwareRouter = Router();

/** @openapi
 * /api/v1/hardware/verify-access:
 *   post: { tags: [Hardware], summary: Card tap, security: [{ deviceKey: [] }], requestBody: { $ref: '#/components/requestBodies/verifyAccess' }, responses: { 200: { description: Decision in data }, 401: { description: INVALID_DEVICE } } }
 */
hardwareRouter.post('/verify-access', route(s.verifyAccess, c.verifyAccess));
/** @openapi
 * /api/v1/hardware/heartbeat:
 *   post: { tags: [Hardware], summary: Heartbeat, security: [{ deviceKey: [] }], requestBody: { $ref: '#/components/requestBodies/readerRef' }, responses: { 200: { description: OK } } }
 */
hardwareRouter.post('/heartbeat', route(s.readerRef, c.heartbeat));
/** @openapi
 * /api/v1/hardware/sync:
 *   post: { tags: [Hardware], summary: Offline allow-list, security: [{ deviceKey: [] }], requestBody: { $ref: '#/components/requestBodies/readerRef' }, responses: { 200: { description: Cards } } }
 */
hardwareRouter.post('/sync', route(s.readerRef, c.sync));
/** @openapi
 * /api/v1/hardware/sync-logs:
 *   post: { tags: [Hardware], summary: Upload offline logs, security: [{ deviceKey: [] }], requestBody: { $ref: '#/components/requestBodies/syncLogs' }, responses: { 200: { description: Counts } } }
 */
hardwareRouter.post('/sync-logs', route(s.syncLogs, c.syncLogs));

export const accessRouter = Router();

/** @openapi
 * /api/v1/access/qr-token:
 *   post: { tags: [Member], summary: 60s single-use QR token, responses: { 200: { description: Token } } }
 */
accessRouter.post('/qr-token', requireRole('USER'), validate(), qrToken);
/** @openapi
 * /api/v1/access/verify-qr:
 *   post: { tags: [Hardware], summary: Verify scanned QR, security: [{ deviceKey: [] }], requestBody: { $ref: '#/components/requestBodies/verifyQr' }, responses: { 200: { description: Decision in data } } }
 */
accessRouter.post('/verify-qr', route(s.verifyQr, c.verifyQr));
