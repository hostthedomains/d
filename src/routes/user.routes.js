import { Router } from 'express';
import * as c from '../controllers/user.controller.js';
import * as s from '../validators/schemas.js';
import { validate } from '../middleware/validate.js';
import { requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireRole('USER'));

/** @openapi
 * /api/v1/me/memberships:
 *   get: { tags: [Member], summary: All memberships, responses: { 200: { description: OK } } }
 */
router.get('/memberships', validate(), c.memberships);
/** @openapi
 * /api/v1/me/membership/active:
 *   get: { tags: [Member], summary: Active memberships, responses: { 200: { description: OK } } }
 */
router.get('/membership/active', validate(), c.activeMemberships);
/** @openapi
 * /api/v1/me/rfid-card:
 *   get: { tags: [Member], summary: My cards, responses: { 200: { description: OK } } }
 */
router.get('/rfid-card', validate(), c.cards);
/** @openapi
 * /api/v1/me/rfid-card/report-lost:
 *   post: { tags: [Member], summary: Report card lost, requestBody: { $ref: '#/components/requestBodies/reportLost' }, responses: { 200: { description: OK } } }
 */
router.post('/rfid-card/report-lost', validate({ body: s.reportLost }), c.reportLost);
/** @openapi
 * /api/v1/me/checkins:
 *   get: { tags: [Member], summary: My check-ins, responses: { 200: { description: OK } } }
 */
router.get('/checkins', validate({ query: s.pageQuery }), c.checkins);

export default router;
