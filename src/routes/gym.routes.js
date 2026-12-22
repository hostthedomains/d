import { Router } from 'express';
import * as c from '../controllers/gym.controller.js';
import * as s from '../validators/schemas.js';
import { validate } from '../middleware/validate.js';
import { loadOwnGym, requireRole } from '../middleware/auth.js';

const router = Router();
const owner = requireRole('GYM_OWNER');

/** @openapi
 * /api/v1/gyms/discover:
 *   get:
 *     tags: [Member]
 *     summary: Find gyms
 *     parameters:
 *       - { in: query, name: lat, schema: { type: number } }
 *       - { in: query, name: lng, schema: { type: number } }
 *       - { in: query, name: radiusKm, schema: { type: number } }
 *       - { in: query, name: city, schema: { type: string } }
 *       - { in: query, name: maxPrice, schema: { type: number } }
 *       - { in: query, name: facilities, schema: { type: string } }
 *     responses: { 200: { description: OK } }
 */
router.get('/gyms/discover', requireRole('USER'), validate({ query: s.discoverQuery }), c.discover);
/** @openapi
 * /api/v1/gyms:
 *   post: { tags: [Owner], summary: Create or update own gym, requestBody: { $ref: '#/components/requestBodies/gym' }, responses: { 200: { description: Updated }, 201: { description: Created } } }
 */
router.post('/gyms', owner, validate({ body: s.gym }), c.upsertGym);
/** @openapi
 * /api/v1/gyms/me:
 *   get: { tags: [Owner], summary: Own gym, responses: { 200: { description: OK } } }
 */
router.get('/gyms/me', owner, loadOwnGym, validate(), c.myGym);
/** @openapi
 * /api/v1/readers:
 *   get: { tags: [Owner], summary: Own gym readers, responses: { 200: { description: OK } } }
 */
router.get('/readers', owner, loadOwnGym, validate(), c.readers);

export default router;
