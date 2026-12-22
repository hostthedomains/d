import { fileURLToPath } from 'node:url';
import swaggerJsdoc from 'swagger-jsdoc';
import { z } from 'zod';
import * as schemas from '../validators/schemas.js';

const bodies = [
  'register', 'login', 'refresh', 'changePassword', 'createOwner', 'updateUser', 'createReader', 'gym', 'createPlan',
  'updatePlan', 'addMember', 'updateMember', 'enrollStart', 'assign', 'cardOnly', 'reportLost', 'verifyAccess',
  'readerRef', 'verifyQr', 'syncLogs',
];
// Request bodies come from the Zod schemas, so docs and validation cannot drift.
const requestBodies = Object.fromEntries(
  bodies.map((name) => {
    const { $schema, ...schema } = z.toJSONSchema(schemas[name], { io: 'input', unrepresentable: 'any', target: 'openapi-3.0' });
    return [name, { required: true, content: { 'application/json': { schema } } }];
  }),
);
const pathParam = (name) => ({ in: 'path', name, required: true, schema: { type: 'string' } });

export const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: '3.0.3',
    info: { title: 'PandaFit API', version: '1.0.0' },
    components: {
      securitySchemes: {
        bearer: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
        deviceKey: { type: 'apiKey', in: 'header', name: 'X-Device-Key' },
      },
      requestBodies,
      parameters: { id: pathParam('id'), sessionId: pathParam('sessionId') },
    },
    security: [{ bearer: [] }],
  },
  apis: [fileURLToPath(new URL('../routes', import.meta.url)).replaceAll('\\', '/') + '/*.js'],
});
