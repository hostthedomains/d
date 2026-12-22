import { DoorReader } from '../models/DoorReader.js';
import { AppError } from '../utils/apiResponse.js';
import { REASONS } from '../utils/constants.js';
import { sha256 } from '../utils/helpers.js';
import { logger } from '../utils/logger.js';

const reject = () => new AppError(401, 'INVALID_DEVICE', REASONS.INVALID_DEVICE);

/**
 * API keys are 256-bit random values, so a fast SHA-256 is sufficient (bcrypt
 * would add a delay to every door tap) and allows an indexed lookup by hash.
 */
export async function deviceAuth(req, _res, next) {
  const key = req.get('x-device-key');
  const reader = key ? await DoorReader.findOne({ apiKeyHash: sha256(key) }) : null;
  if (!reader) {
    logger.warn('Rejected device request', { ip: req.ip, path: req.originalUrl });
    throw reject();
  }
  req.reader = reader;
  next();
}

/** Runs after validation: the key must belong to the gym (and reader) named in the body. */
export async function matchDevice(req, _res, next) {
  const { gymId, readerId } = req.valid.body;
  if (String(req.reader.gymId) !== gymId || (readerId && req.reader.id !== readerId)) throw reject();
  await DoorReader.updateOne({ _id: req.reader._id }, { $set: { status: 'ONLINE', lastSeenAt: new Date() } });
  next();
}
