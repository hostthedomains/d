import { AppError, fail } from '../utils/apiResponse.js';
import { logger } from '../utils/logger.js';

export const notFoundHandler = (req, res) => fail(res, 404, 'NOT_FOUND', `No route for ${req.method} ${req.path}`);

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err instanceof AppError) return fail(res, err.status, err.code, err.message, err.details);
  if (err.code === 11000) {
    return fail(res, 409, 'DUPLICATE', `Already exists: ${Object.keys(err.keyValue ?? {}).join(', ')}`);
  }
  if (err.type === 'entity.parse.failed') return fail(res, 400, 'BAD_JSON', 'Malformed JSON body');
  if (err.type === 'entity.too.large') return fail(res, 413, 'TOO_LARGE', 'Request body is too large');
  logger.error('Unhandled error', { error: err.message, stack: err.stack, path: req.originalUrl });
  return fail(res, 500, 'INTERNAL', 'Something went wrong');
}
