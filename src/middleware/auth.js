import { User } from '../models/User.js';
import { Gym } from '../models/Gym.js';
import { AppError, forbidden } from '../utils/apiResponse.js';
import { verifyAccessToken } from '../utils/generateTokens.js';

const unauthorized = () => new AppError(401, 'UNAUTHORIZED', 'Authentication required');

export async function authenticate(req, _res, next) {
  const [scheme, token] = (req.get('authorization') || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw unauthorized();
  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    throw unauthorized();
  }
  // Loaded per request so deactivation and role changes take effect at once.
  const user = await User.findById(payload.sub);
  if (!user?.isActive) throw unauthorized();
  req.user = user;
  next();
}

export const requireRole = (...roles) => [
  authenticate,
  (req, _res, next) => next(roles.includes(req.user.role) ? undefined : forbidden()),
];

/** Sets req.gym from the owner's account, never from client input. */
export async function loadOwnGym(req, _res, next) {
  const gym = await Gym.findOne({ ownerId: req.user._id });
  if (!gym) throw new AppError(404, 'NO_GYM', 'Create your gym profile first');
  req.gym = gym;
  next();
}

export function requireApprovedGym(req, _res, next) {
  next(req.gym.status === 'APPROVED' ? undefined : forbidden('Gym is awaiting approval'));
}
