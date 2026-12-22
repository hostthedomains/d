import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { QR_TTL_SECONDS } from './constants.js';

// QR tokens use their own key, so they can never be replayed as access tokens.
const qrSecret = crypto.createHmac('sha256', env.JWT_SECRET).update('pandafit-qr').digest('hex');
const algorithm = 'HS256';

export const signAccessToken = (user) =>
  jwt.sign({ role: user.role }, env.JWT_SECRET, { subject: String(user._id), expiresIn: env.JWT_ACCESS_TTL, algorithm });

export const signRefreshToken = (user, jti) =>
  jwt.sign({}, env.JWT_REFRESH_SECRET, { subject: String(user._id), jwtid: jti, expiresIn: env.JWT_REFRESH_TTL, algorithm });

export const signQrToken = (userId) =>
  jwt.sign({}, qrSecret, { subject: String(userId), jwtid: crypto.randomUUID(), expiresIn: QR_TTL_SECONDS, algorithm });

export const verifyAccessToken = (t) => jwt.verify(t, env.JWT_SECRET, { algorithms: [algorithm] });
export const verifyRefreshToken = (t) => jwt.verify(t, env.JWT_REFRESH_SECRET, { algorithms: [algorithm] });
export const verifyQrToken = (t) => jwt.verify(t, qrSecret, { algorithms: [algorithm] });
