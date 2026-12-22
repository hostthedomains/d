import { z } from 'zod';
import { AppError } from '../utils/apiResponse.js';

const empty = z.object({});

/** Validates body, query and params. Handlers read only req.valid; unknown keys are stripped. */
export const validate = ({ body = empty, query = empty, params } = {}) => (req, _res, next) => {
  req.valid = {};
  for (const [part, schema] of Object.entries({ body, query, params })) {
    if (!schema) continue;
    const result = schema.safeParse(req[part] ?? {});
    if (!result.success) {
      const details = result.error.issues.map((i) => ({ field: [part, ...i.path].join('.'), message: i.message }));
      return next(new AppError(422, 'VALIDATION_ERROR', 'Invalid request', details));
    }
    req.valid[part] = result.data;
  }
  return next();
};
