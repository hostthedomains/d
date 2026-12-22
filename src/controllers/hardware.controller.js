import { Checkin } from '../models/Checkin.js';
import { RfidCard } from '../models/RfidCard.js';
import { Membership } from '../models/Membership.js';
import { User } from '../models/User.js';
import { Gym } from '../models/Gym.js';
import { verifyByCard, verifyByQr } from '../services/access.service.js';
import { captureUid } from '../services/rfid.service.js';
import { ok } from '../utils/apiResponse.js';
import { normalizeUid } from '../utils/helpers.js';
import { CARD_STATUS, GYM_STATUS, MEMBERSHIP_STATUS, METHODS } from '../utils/constants.js';

const OFFLINE_HORIZON_MS = 7 * 86_400_000;

export async function verifyAccess(req, res) {
  const { cardUid, gymId } = req.valid.body;
  const session = await captureUid(req.reader._id, cardUid);
  if (session) return ok(res, { access: false, action: 'ENROLL_PENDING', sessionId: session.id });
  return ok(res, await verifyByCard(cardUid, gymId, req.reader._id));
}

export const verifyQr = async (req, res) =>
  ok(res, await verifyByQr(req.valid.body.qrToken, req.valid.body.gymId, req.reader._id));

export const heartbeat = (_req, res) => ok(res, { serverTime: new Date() });

/** Allow-list for offline use. Readers must enforce validFrom/validUntil locally. */
export async function sync(req, res) {
  const { gymId } = req.reader;
  const now = new Date();
  const meta = { serverTime: now };
  if (!(await Gym.exists({ _id: gymId, status: GYM_STATUS.APPROVED }))) return ok(res, { cards: [] }, { meta });

  const memberships = await Membership.find({
    gymId,
    status: MEMBERSHIP_STATUS.ACTIVE,
    startDate: { $lte: new Date(now.getTime() + OFFLINE_HORIZON_MS) },
    endDate: { $gte: now },
  }).lean();
  const userIds = await User.distinct('_id', { _id: { $in: memberships.map((m) => m.userId) }, isActive: true });
  const cards = await RfidCard.find({ userId: { $in: userIds }, status: CARD_STATUS.ACTIVE }).lean();

  const list = cards.flatMap((card) =>
    memberships
      .filter((m) => String(m.userId) === String(card.userId))
      .map((m) => ({ cardUid: card.cardUid, validFrom: m.startDate, validUntil: m.endDate })),
  );
  return ok(res, { cards: list }, { meta });
}

/** Stores what the reader did while offline. Re-sending the same eventId is harmless. */
export async function syncLogs(req, res) {
  const { gymId } = req.reader;
  const limit = Date.now() + 5 * 60_000;
  let inserted = 0;
  let duplicates = 0;
  const rejected = [];

  for (const entry of req.valid.body.logs) {
    const at = new Date(entry.timestamp);
    if (at.getTime() > limit) {
      rejected.push({ eventId: entry.eventId, reason: 'timestamp is in the future' });
      continue;
    }
    const cardUid = normalizeUid(entry.cardUid);
    const card = await RfidCard.findOne({ cardUid }).lean();
    const membership = card?.userId
      ? await Membership.findOne({ userId: card.userId, gymId, startDate: { $lte: at }, endDate: { $gte: at } }).lean()
      : null;
    // Do not attach another gym's member to this gym's log.
    const known = membership || String(card?.gymId) === String(gymId);
    try {
      await Checkin.create({
        gymId,
        readerId: req.reader._id,
        eventId: entry.eventId,
        cardUid,
        userId: known ? (card?.userId ?? null) : null,
        membershipId: membership?._id ?? null,
        method: METHODS.RFID,
        result: entry.result,
        reason: entry.reason ?? null,
        timestamp: at,
        offline: true,
      });
      inserted += 1;
    } catch (err) {
      if (err.code !== 11000) throw err;
      duplicates += 1;
    }
  }
  ok(res, { inserted, duplicates, rejected });
}
