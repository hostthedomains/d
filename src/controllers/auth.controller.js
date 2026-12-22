import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { AppError, ok } from '../utils/apiResponse.js';
import { normalizePhone, publicUser } from '../utils/helpers.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/generateTokens.js';

const invalid = (message) => new AppError(401, 'UNAUTHORIZED', message);
// Compared against when the phone is unknown, so timing does not reveal accounts.
const dummyHash = bcrypt.hashSync('not-a-real-password', 12);

async function issueTokens(user) {
  const jti = crypto.randomUUID();
  // Keep at most 5 signed-in devices.
  await User.updateOne({ _id: user._id }, { $push: { refreshJtis: { $each: [jti], $slice: -5 } } });
  return { accessToken: signAccessToken(user), refreshToken: signRefreshToken(user, jti) };
}

export async function register(req, res) {
  const { name, phone, password, email } = req.valid.body;
  const user = await User.create({
    name, email, phone: normalizePhone(phone), passwordHash: await bcrypt.hash(password, 12),
  });
  ok(res, { user: publicUser(user), ...(await issueTokens(user)) }, { status: 201 });
}

export async function login(req, res) {
  const { phone, password } = req.valid.body;
  const user = await User.findOne({ phone: normalizePhone(phone) }).select('+passwordHash');
  const match = await bcrypt.compare(password, user?.passwordHash ?? dummyHash);
  if (!user || !match || !user.isActive) throw invalid('Invalid phone or password');
  ok(res, { user: publicUser(user), ...(await issueTokens(user)) });
}

export async function refresh(req, res) {
  let payload;
  try {
    payload = verifyRefreshToken(req.valid.body.refreshToken);
  } catch {
    throw invalid('Invalid refresh token');
  }
  // Rotation: each refresh token works once. Reuse signals theft, so sign out everywhere.
  const user = await User.findOneAndUpdate(
    { _id: payload.sub, isActive: true, refreshJtis: payload.jti },
    { $pull: { refreshJtis: payload.jti } },
  );
  if (!user) {
    await User.updateOne({ _id: payload.sub }, { $set: { refreshJtis: [] } });
    throw invalid('Refresh token is no longer valid');
  }
  ok(res, await issueTokens(user));
}

export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.valid.body;
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) throw invalid('Current password is wrong');
  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.refreshJtis = [];
  await user.save();
  ok(res, await issueTokens(user));
}

export const me = (req, res) => ok(res, publicUser(req.user));
