import { RfidCard } from '../models/RfidCard.js';
import { User } from '../models/User.js';
import { Gym } from '../models/Gym.js';
import { Membership } from '../models/Membership.js';
import { Checkin } from '../models/Checkin.js';
import { PassbackLock } from '../models/PassbackLock.js';
import { QrNonce } from '../models/QrNonce.js';
import {
  CARD_STATUS as CS, GYM_STATUS, MEMBERSHIP_STATUS as MS, METHODS, REASONS, RESULTS,
} from '../utils/constants.js';
import { normalizeUid } from '../utils/helpers.js';
import { verifyQrToken } from '../utils/generateTokens.js';
import { env } from '../config/env.js';

async function evaluateUser(userId, gymId, now) {
  if (!(await Gym.exists({ _id: gymId, status: GYM_STATUS.APPROVED }))) return { reason: 'GYM_NOT_APPROVED' };
  const user = await User.findById(userId);
  if (!user?.isActive) return { reason: 'USER_INACTIVE' };

  const base = { userId, gymId };
  const membership = await Membership.findOne({
    ...base, status: MS.ACTIVE, startDate: { $lte: now }, endDate: { $gte: now },
  });
  if (membership) return { user, membership };
  if (await Membership.exists({ ...base, status: MS.ACTIVE, startDate: { $gt: now } })) {
    return { user, reason: 'MEMBERSHIP_NOT_STARTED' };
  }
  const lapsed = await Membership.exists({
    ...base, $or: [{ status: MS.EXPIRED }, { status: MS.ACTIVE, endDate: { $lt: now } }],
  });
  return { user, reason: lapsed ? 'MEMBERSHIP_EXPIRED' : 'NO_MEMBERSHIP' };
}

/** Atomically claims the anti-passback window. False means the member just entered. */
async function claimEntry(userId, gymId, now) {
  if (env.ANTI_PASSBACK_SECONDS === 0) return true;
  try {
    await PassbackLock.findOneAndUpdate(
      { userId, gymId, until: { $lte: now } },
      { $set: { until: new Date(now.getTime() + env.ANTI_PASSBACK_SECONDS * 1000) } },
      { upsert: true },
    );
    return true;
  } catch (err) {
    if (err.code === 11000) return false;
    throw err;
  }
}

async function decide({ gymId, readerId, method, cardUid = null, userId = null, reason = null, cardGymId }) {
  const now = new Date();
  let user = null;
  let membership = null;

  if (!reason) {
    ({ user, membership = null, reason = null } = await evaluateUser(userId, gymId, now));
    if (reason === 'NO_MEMBERSHIP' && cardGymId && String(cardGymId) !== String(gymId)) reason = 'WRONG_GYM';
    if (!reason && !(await claimEntry(userId, gymId, now))) reason = 'ALREADY_INSIDE';
  }

  const checkin = await Checkin.create({
    userId,
    gymId,
    readerId,
    method,
    cardUid,
    membershipId: membership?._id ?? null,
    result: reason ? RESULTS.DENIED : RESULTS.ALLOWED,
    reason,
    timestamp: now,
  });

  if (reason) {
    return { access: false, action: 'KEEP_LOCKED', reason, message: REASONS[reason], checkinId: checkin.id };
  }
  return {
    access: true,
    action: 'OPEN_DOOR',
    durationMs: env.DOOR_OPEN_MS,
    user: { id: user.id, name: user.name, membershipEndsOn: membership.endDate },
    checkinId: checkin.id,
  };
}

export async function verifyByCard(cardUid, gymId, readerId) {
  const uid = normalizeUid(cardUid);
  const card = await RfidCard.findOne({ cardUid: uid });
  let reason = null;
  if (!card) reason = 'UNKNOWN_CARD';
  else if (card.status === CS.BLOCKED) reason = 'CARD_BLOCKED';
  else if (card.status === CS.LOST) reason = 'CARD_LOST';
  else if (card.status !== CS.ACTIVE || !card.userId) reason = 'CARD_UNASSIGNED';
  return decide({
    gymId, readerId, method: METHODS.RFID, cardUid: uid, userId: card?.userId ?? null, cardGymId: card?.gymId, reason,
  });
}

export async function verifyByQr(qrToken, gymId, readerId = null) {
  let userId = null;
  let reason = null;
  try {
    const payload = verifyQrToken(qrToken);
    userId = payload.sub;
    await QrNonce.create({ jti: payload.jti, expiresAt: new Date(payload.exp * 1000) });
  } catch (err) {
    if (err.code === 11000) reason = 'QR_USED';
    else if (err.name === 'TokenExpiredError') reason = 'QR_EXPIRED';
    else if (err.name === 'JsonWebTokenError') reason = 'QR_INVALID';
    else throw err;
  }
  return decide({ gymId, readerId, method: METHODS.APP_QR, userId, reason });
}
