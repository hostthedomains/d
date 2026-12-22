import { RfidCard } from '../models/RfidCard.js';
import { EnrollSession } from '../models/EnrollSession.js';
import { DoorReader } from '../models/DoorReader.js';
import { Membership } from '../models/Membership.js';
import { CARD_STATUS as CS, ENROLL_STATUS as ES, ENROLL_TTL_SECONDS } from '../utils/constants.js';
import { badRequest, conflict, notFound } from '../utils/apiResponse.js';
import { normalizeUid } from '../utils/helpers.js';

async function assertMember(userId, gymId) {
  if (!(await Membership.exists({ userId, gymId }))) throw notFound('Member of this gym');
}

/** Only new or UNASSIGNED cards can be assigned; anything else needs an explicit unassign first. */
async function assignCard({ cardUid, userId, gymId, ownerId }) {
  const uid = normalizeUid(cardUid);
  const change = { userId, status: CS.ACTIVE, assignedAt: new Date(), assignedBy: ownerId };
  const reused = await RfidCard.findOneAndUpdate(
    { cardUid: uid, gymId, status: CS.UNASSIGNED },
    { $set: change },
    { new: true },
  );
  if (reused) return reused;

  const existing = await RfidCard.findOne({ cardUid: uid });
  if (!existing) return RfidCard.create({ cardUid: uid, gymId, ...change });
  if (String(existing.gymId) !== String(gymId)) throw conflict('Card is registered to another gym');
  if (existing.status === CS.ACTIVE && String(existing.userId) === String(userId)) return existing;
  throw conflict(`Card is ${existing.status}; unassign it before reassigning`);
}

export async function startEnroll({ gymId, ownerId, readerId, targetUserId }) {
  if (!(await DoorReader.exists({ _id: readerId, gymId }))) throw notFound('Reader');
  await assertMember(targetUserId, gymId);
  await EnrollSession.updateMany({ readerId, status: ES.WAITING }, { $set: { status: ES.EXPIRED } });
  return EnrollSession.create({
    gymId,
    ownerId,
    readerId,
    targetUserId,
    expiresAt: new Date(Date.now() + ENROLL_TTL_SECONDS * 1000),
  });
}

/** Returns the session if this tap was consumed by enrolment, otherwise null. */
export async function captureUid(readerId, cardUid) {
  const uid = normalizeUid(cardUid);
  const waiting = { readerId, status: ES.WAITING, expiresAt: { $gt: new Date() } };
  if (!(await EnrollSession.exists(waiting))) return null;
  // A card already in use is a member walking in, not the new card.
  if (await RfidCard.exists({ cardUid: uid, status: CS.ACTIVE })) return null;
  return EnrollSession.findOneAndUpdate(waiting, { $set: { status: ES.CAPTURED, capturedUid: uid } }, { new: true });
}

export async function getSession(sessionId, gymId) {
  const session = await EnrollSession.findOne({ _id: sessionId, gymId }).lean();
  if (!session) throw notFound('Enrol session');
  if (session.status !== ES.ASSIGNED && session.expiresAt <= new Date()) session.status = ES.EXPIRED;
  return session;
}

export async function confirmAssign({ sessionId, gymId, ownerId }) {
  const session = await EnrollSession.findOneAndUpdate(
    { _id: sessionId, gymId, status: ES.CAPTURED, expiresAt: { $gt: new Date() } },
    { $set: { status: ES.ASSIGNED } },
    { new: true },
  );
  if (!session) throw badRequest('Session is not awaiting confirmation (no card tapped, expired or already used)');
  try {
    return await assignCard({ cardUid: session.capturedUid, userId: session.targetUserId, gymId, ownerId });
  } catch (err) {
    await EnrollSession.updateOne({ _id: session._id }, { $set: { status: ES.CAPTURED } });
    throw err;
  }
}

export async function manualAssign({ cardUid, userId, gymId, ownerId }) {
  await assertMember(userId, gymId);
  return assignCard({ cardUid, userId, gymId, ownerId });
}

async function updateOwnCard(cardUid, gymId, change) {
  const card = await RfidCard.findOneAndUpdate({ cardUid: normalizeUid(cardUid), gymId }, { $set: change }, { new: true });
  if (!card) throw notFound('Card');
  return card;
}

export const blockCard = ({ cardUid, gymId }) => updateOwnCard(cardUid, gymId, { status: CS.BLOCKED });
export const unassign = ({ cardUid, gymId }) => updateOwnCard(cardUid, gymId, { status: CS.UNASSIGNED, userId: null });
