import { Router } from 'express';
import * as c from '../controllers/checkin.controller.js';
import * as s from '../validators/schemas.js';
import { validate } from '../middleware/validate.js';
import { requireRole } from '../middleware/auth.js';

const router = Router();

/** @openapi
 * /api/v1/checkins:
 *   get:
 *     tags: [Checkins]
 *     summary: Check-in log (owners see their own gym)
 *     parameters:
 *       - { in: query, name: gymId, schema: { type: string } }
 *       - { in: query, name: from, schema: { type: string, format: date } }
 *       - { in: query, name: to, schema: { type: string, format: date } }
 *       - { in: query, name: result, schema: { type: string, enum: [ALLOWED, DENIED] } }
 *       - { in: query, name: page, schema: { type: integer } }
 *       - { in: query, name: limit, schema: { type: integer } }
 *     responses: { 200: { description: OK } }
 */
router.get('/', requireRole('GYM_OWNER', 'ADMIN'), validate({ query: s.checkinQuery }), c.list);

export default router;
