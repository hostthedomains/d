import { rateLimit, ipKeyGenerator } from 'express-rate-limit';
import { fail } from '../utils/apiResponse.js';

const limiter = (limit, extra = {}) =>
  rateLimit({
    windowMs: 60_000,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => process.env.NODE_ENV === 'test',
    handler: (_req, res) => fail(res, 429, 'RATE_LIMITED', 'Too many requests'),
    ...extra,
  });

export const authLimiter = limiter(10);
// Counts only failed requests per IP, to slow down device-key guessing.
export const deviceFailureLimiter = limiter(30, { skipSuccessfulRequests: true });
// Runs after deviceAuth, so the budget is per reader rather than per gym IP.
export const readerLimiter = limiter(120, { keyGenerator: (req) => req.reader?.id ?? ipKeyGenerator(req.ip) });
