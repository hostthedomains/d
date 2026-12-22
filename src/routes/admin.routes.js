import { Router } from 'express';
import * as c from '../controllers/admin.controller.js';
import * as s from '../validators/schemas.js';
import { validate } from '../middleware/validate.js';
import { requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireRole('ADMIN'));

/** @openapi
 * /api/v1/admin/gyms/{id}/approve:
 *   post: { tags: [Admin], summary: Approve gym, parameters: [{ $ref: '#/components/parameters/id' }], responses: { 200: { description: OK } } }
 */
router.post('/gyms/:id/approve', validate({ params: s.idParam }), c.approveGym);
/** @openapi
 * /api/v1/admin/gyms/{id}/reject:
 *   post: { tags: [Admin], summary: Reject gym, parameters: [{ $ref: '#/components/parameters/id' }], responses: { 200: { description: OK } } }
 */
router.post('/gyms/:id/reject', validate({ params: s.idParam }), c.rejectGym);
/** @openapi
 * /api/v1/admin/gyms:
 *   get: { tags: [Admin], summary: List gyms, parameters: [{ in: query, name: status, schema: { type: string } }], responses: { 200: { description: OK } } }
 */
router.get('/gyms', validate({ query: s.gymListQuery }), c.listGyms);
/** @openapi
 * /api/v1/admin/users:
 *   get: { tags: [Admin], summary: List users, parameters: [{ in: query, name: role, schema: { type: string } }], responses: { 200: { description: OK } } }
 */
router.get('/users', validate({ query: s.userListQuery }), c.listUsers);
/** @openapi
 * /api/v1/admin/users/{id}:
 *   patch: { tags: [Admin], summary: Enable or disable user, parameters: [{ $ref: '#/components/parameters/id' }], requestBody: { $ref: '#/components/requestBodies/updateUser' }, responses: { 200: { description: OK } } }
 */
router.patch('/users/:id', validate({ params: s.idParam, body: s.updateUser }), c.updateUser);
/** @openapi
 * /api/v1/admin/owners:
 *   post: { tags: [Admin], summary: Create gym owner, requestBody: { $ref: '#/components/requestBodies/createOwner' }, responses: { 201: { description: Created } } }
 */
router.post('/owners', validate({ body: s.createOwner }), c.createOwner);
/** @openapi
 * /api/v1/admin/analytics:
 *   get: { tags: [Admin], summary: Platform analytics, responses: { 200: { description: OK } } }
 */
router.get('/analytics', validate(), c.analytics);
/** @openapi
 * /api/v1/admin/readers:
 *   post: { tags: [Admin], summary: Create reader (API key shown once), requestBody: { $ref: '#/components/requestBodies/createReader' }, responses: { 201: { description: Created } } }
 */
router.post('/readers', validate({ body: s.createReader }), c.createReader);

export default router;
