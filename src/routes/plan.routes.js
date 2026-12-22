import { Router } from 'express';
import * as c from '../controllers/plan.controller.js';
import * as s from '../validators/schemas.js';
import { validate } from '../middleware/validate.js';
import { authenticate, loadOwnGym, requireRole } from '../middleware/auth.js';

const router = Router();
const owner = requireRole('GYM_OWNER');

/** @openapi
 * /api/v1/plans:
 *   post: { tags: [Plans], summary: Create plan, requestBody: { $ref: '#/components/requestBodies/createPlan' }, responses: { 201: { description: Created } } }
 *   get: { tags: [Plans], summary: List plans, parameters: [{ in: query, name: gymId, schema: { type: string } }], responses: { 200: { description: OK } } }
 */
router.post('/', owner, loadOwnGym, validate({ body: s.createPlan }), c.create);
router.get('/', authenticate, validate({ query: s.planQuery }), c.list);
/** @openapi
 * /api/v1/plans/{id}:
 *   patch: { tags: [Plans], summary: Update plan, parameters: [{ $ref: '#/components/parameters/id' }], requestBody: { $ref: '#/components/requestBodies/updatePlan' }, responses: { 200: { description: OK } } }
 */
router.patch('/:id', owner, loadOwnGym, validate({ params: s.idParam, body: s.updatePlan }), c.update);

export default router;
