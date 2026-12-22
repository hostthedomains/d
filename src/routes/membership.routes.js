import { Router } from 'express';
import * as c from '../controllers/membership.controller.js';
import * as s from '../validators/schemas.js';
import { validate } from '../middleware/validate.js';
import { loadOwnGym, requireApprovedGym, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireRole('GYM_OWNER'), loadOwnGym, requireApprovedGym);

/** @openapi
 * /api/v1/members:
 *   post: { tags: [Members], summary: Add member, requestBody: { $ref: '#/components/requestBodies/addMember' }, responses: { 201: { description: Created } } }
 *   get: { tags: [Members], summary: List members, parameters: [{ in: query, name: status, schema: { type: string } }, { in: query, name: page, schema: { type: integer } }], responses: { 200: { description: OK } } }
 */
router.post('/', validate({ body: s.addMember }), c.add);
router.get('/', validate({ query: s.memberQuery }), c.list);
/** @openapi
 * /api/v1/members/{membershipId}:
 *   patch: { tags: [Members], summary: 'Extend, cancel or renew', parameters: [{ in: path, name: membershipId, required: true, schema: { type: string } }], requestBody: { $ref: '#/components/requestBodies/updateMember' }, responses: { 200: { description: OK } } }
 */
router.patch('/:membershipId', validate({ params: s.membershipParam, body: s.updateMember }), c.update);

export default router;
