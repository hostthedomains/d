import { Membership } from '../models/Membership.js';
import { RfidCard } from '../models/RfidCard.js';
import { Checkin } from '../models/Checkin.js';
import * as audit from '../services/audit.service.js';
import { effectiveStatus } from '../services/membership.service.js';
import { notFound, ok } from '../utils/apiResponse.js';
import { pageMeta, paginate } from '../utils/helpers.js';
import { signQrToken } from '../utils/generateTokens.js';
import { CARD_STATUS, MEMBERSHIP_STATUS, QR_TTL_SECONDS } from '../utils/constants.js';

const find = (filter) =>
  Membership.find(filter).sort({ endDate: -1 })
    .populate('gymId', 'name city address').populate('planId', 'name durationDays');
const view = (m) => ({ ...m.toObject(), status: effectiveStatus(m) });

export const memberships = async (req, res) => ok(res, (await find({ userId: req.user._id })).map(view));

/** A list: a member can be active at more than one gym. */
export async function activeMemberships(req, res) {
  const now = new Date();
  const items = await find({
    userId: req.user._id, status: MEMBERSHIP_STATUS.ACTIVE, startDate: { $lte: now }, endDate: { $gte: now },
  });
  ok(res, items.map(view));
}

export const cards = async (req, res) =>
  ok(res, await RfidCard.find({ userId: req.user._id }).populate('gymId', 'name'));

/** Without cardId, every active card is marked lost. */
export async function reportLost(req, res) {
  const { cardId } = req.valid.body;
  const filter = { userId: req.user._id, status: CARD_STATUS.ACTIVE, ...(cardId && { _id: cardId }) };
  const found = await RfidCard.find(filter);
  if (!found.length) throw notFound('Active card');
  const ids = found.map((c) => c._id);
  await RfidCard.updateMany({ _id: { $in: ids } }, { $set: { status: CARD_STATUS.LOST } });
  await Promise.all(ids.map((id) => audit.log(req.user._id, req.user.role, 'CARD_LOST', 'RfidCard', id)));
  ok(res, { reported: ids.length });
}

export async function checkins(req, res) {
  const filter = { userId: req.user._id };
  const { skip, limit } = paginate(req.valid.query);
  const [items, total] = await Promise.all([
    Checkin.find(filter).sort({ timestamp: -1 }).skip(skip).limit(limit).populate('gymId', 'name'),
    Checkin.countDocuments(filter),
  ]);
  ok(res, items, { meta: pageMeta(req.valid.query, total) });
}

export const qrToken = (req, res) => ok(res, { qrToken: signQrToken(req.user._id), expiresIn: QR_TTL_SECONDS });
