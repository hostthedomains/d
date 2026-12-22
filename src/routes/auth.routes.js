import { Router } from 'express';
import * as c from '../controllers/auth.controller.js';
import * as s from '../validators/schemas.js';
import { validate } from '../middleware/validate.js';
import { authenticate } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';

const router = Router();
router.use(authLimiter);

/** @openapi
 * /api/v1/auth/register:
 *   post: { tags: [Auth], summary: Member signup, security: [], requestBody: { $ref: '#/components/requestBodies/register' }, responses: { 201: { description: Created } } }
 */
router.post('/register', validate({ body: s.register }), c.register);
/** @openapi
 * /api/v1/auth/login:
 *   post: { tags: [Auth], summary: Login, security: [], requestBody: { $ref: '#/components/requestBodies/login' }, responses: { 200: { description: Tokens } } }
 */
router.post('/login', validate({ body: s.login }), c.login);
/** @openapi
 * /api/v1/auth/refresh:
 *   post: { tags: [Auth], summary: Rotate refresh token, security: [], requestBody: { $ref: '#/components/requestBodies/refresh' }, responses: { 200: { description: Tokens } } }
 */
router.post('/refresh', validate({ body: s.refresh }), c.refresh);
/** @openapi
 * /api/v1/auth/change-password:
 *   post: { tags: [Auth], summary: Change password, requestBody: { $ref: '#/components/requestBodies/changePassword' }, responses: { 200: { description: Tokens } } }
 */
router.post('/change-password', authenticate, validate({ body: s.changePassword }), c.changePassword);
/** @openapi
 * /api/v1/auth/me:
 *   get: { tags: [Auth], summary: Current user, responses: { 200: { description: OK } } }
 */
router.get('/me', authenticate, validate(), c.me);

export default router;
