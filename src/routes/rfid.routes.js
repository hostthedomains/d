import { Router } from 'express';
import * as c from '../controllers/rfid.controller.js';
import * as s from '../validators/schemas.js';
import { validate } from '../middleware/validate.js';
import { loadOwnGym, requireApprovedGym, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireRole('GYM_OWNER'), loadOwnGym, requireApprovedGym);

/** @openapi
 * /api/v1/rfid/enroll/start:
 *   post: { tags: [RFID], summary: Start enrolment, requestBody: { $ref: '#/components/requestBodies/enrollStart' }, responses: { 201: { description: Session } } }
 */
router.post('/enroll/start', validate({ body: s.enrollStart }), c.enrollStart);
/** @openapi
 * /api/v1/rfid/enroll/{sessionId}:
 *   get: { tags: [RFID], summary: Poll enrolment, parameters: [{ $ref: '#/components/parameters/sessionId' }], responses: { 200: { description: Session } } }
 */
router.get('/enroll/:sessionId', validate({ params: s.sessionParam }), c.enrollStatus);
/** @openapi
 * /api/v1/rfid/enroll/{sessionId}/confirm:
 *   post: { tags: [RFID], summary: Confirm captured card, parameters: [{ $ref: '#/components/parameters/sessionId' }], responses: { 200: { description: Card } } }
 */
router.post('/enroll/:sessionId/confirm', validate({ params: s.sessionParam }), c.enrollConfirm);
/** @openapi
 * /api/v1/rfid/assign:
 *   post: { tags: [RFID], summary: Assign by UID, requestBody: { $ref: '#/components/requestBodies/assign' }, responses: { 200: { description: Card } } }
 */
router.post('/assign', validate({ body: s.assign }), c.assign);
/** @openapi
 * /api/v1/rfid/unassign:
 *   post: { tags: [RFID], summary: Unassign card, requestBody: { $ref: '#/components/requestBodies/cardOnly' }, responses: { 200: { description: Card } } }
 */
router.post('/unassign', validate({ body: s.cardOnly }), c.unassign);
/** @openapi
 * /api/v1/rfid/block:
 *   post: { tags: [RFID], summary: Block card, requestBody: { $ref: '#/components/requestBodies/cardOnly' }, responses: { 200: { description: Card } } }
 */
router.post('/block', validate({ body: s.cardOnly }), c.block);

export default router;
