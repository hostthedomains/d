import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Plan } from '../models/Plan.js';
import { Membership } from '../models/Membership.js';
import { MEMBERSHIP_STATUS as ST, ROLES } from '../utils/constants.js';
import { badRequest, conflict, notFound } from '../utils/apiResponse.js';
import { normalizePhone, toStartDate, toEndDate } from '../utils/helpers.js';

async function getPlan(planId, gymId) {
  const plan = await Plan.findOne({ _id: planId, gymId, isActive: true });
  if (!plan) throw notFound('Active plan');
  return plan;
}

function period(plan, startDate, endDate) {
  const start = toStartDate(startDate);
  let end;
  if (endDate) end = toEndDate(endDate);
  else end = new Date(start.getTime() + plan.durationDays * 86_400_000 - 1);
  if (end <= start) throw badRequest('endDate must be after startDate');
  return { startDate: start, endDate: end };
}

async function assertNoOverlap(userId, gymId, { startDate, endDate }, excludeId) {
  const clash = await Membership.exists({
    userId,
    gymId,
    status: ST.ACTIVE,
    startDate: { $lte: endDate },
    endDate: { $gte: startDate },
    ...(excludeId && { _id: { $ne: excludeId } }),
  });
  if (clash) throw conflict('Member already has an active membership overlapping these dates');
}

const statusFor = (endDate) => (endDate < new Date() ? ST.EXPIRED : ST.ACTIVE);

export async function createMembership({ gymId, ownerId, data }) {
  const plan = await getPlan(data.planId, gymId);
  const dates = period(plan, data.startDate, data.endDate);
  const phone = normalizePhone(data.phone);

  let user = await User.findOne({ phone });
  let temporaryPassword = null;
  if (user && user.role !== ROLES.USER) throw conflict('This phone number belongs to a staff account');
  if (user) {
    // The existing profile is never edited by a gym owner.
    await assertNoOverlap(user._id, gymId, dates);
  } else {
    // Shown once to the owner to hand to the member. Claiming an account by
    // phone number alone would let anyone take it over (there is no OTP yet).
    temporaryPassword = crypto.randomBytes(9).toString('base64url');
    user = await User.create({ name: data.name, phone, passwordHash: await bcrypt.hash(temporaryPassword, 12) });
  }

  const membership = await Membership.create({
    userId: user._id,
    gymId,
    planId: plan._id,
    ...dates,
    status: statusFor(dates.endDate),
    amountPaid: data.amountPaid,
    paymentMode: data.paymentMode,
    addedBy: ownerId,
  });
  return { user, membership, temporaryPassword };
}

/** Creates a new record so the payment history of the old term is kept. */
export async function renewMembership({ membership, ownerId, data }) {
  const plan = await getPlan(data.planId ?? membership.planId, membership.gymId);
  // Default start: right after the current term, or now if it has lapsed.
  const next = new Date(Math.max(membership.endDate.getTime() + 1, Date.now()));
  const dates = period(plan, data.startDate ?? next.toISOString(), data.endDate);
  await assertNoOverlap(membership.userId, membership.gymId, dates);
  return Membership.create({
    userId: membership.userId,
    gymId: membership.gymId,
    planId: plan._id,
    ...dates,
    status: statusFor(dates.endDate),
    amountPaid: data.amountPaid,
    paymentMode: data.paymentMode,
    addedBy: ownerId,
  });
}

export async function extendMembership({ membership, data }) {
  if (membership.status === ST.CANCELLED) throw badRequest('A cancelled membership cannot be extended');
  const endDate = toEndDate(data.endDate);
  if (endDate <= membership.endDate) throw badRequest('New endDate must be later than the current one');
  await assertNoOverlap(membership.userId, membership.gymId, { startDate: membership.startDate, endDate }, membership._id);
  membership.endDate = endDate;
  membership.status = statusFor(endDate);
  membership.amountPaid += data.amountPaid ?? 0;
  return membership.save();
}

export async function cancelMembership(membership) {
  membership.status = ST.CANCELLED;
  return membership.save();
}

export async function expireMemberships(now = new Date()) {
  const res = await Membership.updateMany({ status: ST.ACTIVE, endDate: { $lt: now } }, { $set: { status: ST.EXPIRED } });
  return res.modifiedCount;
}

/** Stored status can lag the cron by up to an hour; report the true one. */
export function effectiveStatus(m, now = new Date()) {
  return m.status === ST.ACTIVE && m.endDate < now ? ST.EXPIRED : m.status;
}
