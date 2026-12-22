import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Gym } from '../models/Gym.js';
import { Membership } from '../models/Membership.js';
import { Checkin } from '../models/Checkin.js';
import { DoorReader } from '../models/DoorReader.js';
import * as audit from '../services/audit.service.js';
import { badRequest, notFound, ok } from '../utils/apiResponse.js';
import { normalizePhone, pageMeta, paginate, publicUser, sha256, toStartDate } from '../utils/helpers.js';
import { GYM_STATUS, MEMBERSHIP_STATUS, ROLES } from '../utils/constants.js';
import { env } from '../config/env.js';

const record = (req, action, entity, entityId, meta) =>
  audit.log(req.user._id, req.user.role, action, entity, entityId, meta);

const decideGym = (status) => async (req, res) => {
  const gym = await Gym.findByIdAndUpdate(req.valid.params.id, { status }, { new: true });
  if (!gym) throw notFound('Gym');
  await record(req, `GYM_${status}`, 'Gym', gym._id);
  ok(res, gym);
};
export const approveGym = decideGym(GYM_STATUS.APPROVED);
export const rejectGym = decideGym(GYM_STATUS.REJECTED);

async function list(Model, filter, query, res, map = (d) => d) {
  const { skip, limit } = paginate(query);
  const [items, total] = await Promise.all([
    Model.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Model.countDocuments(filter),
  ]);
  ok(res, items.map(map), { meta: pageMeta(query, total) });
}

export const listGyms = (req, res) => {
  const { status } = req.valid.query;
  return list(Gym, status ? { status } : {}, req.valid.query, res);
};
export const listUsers = (req, res) => {
  const { role } = req.valid.query;
  return list(User, role ? { role } : {}, req.valid.query, res, publicUser);
};

export async function createOwner(req, res) {
  const { name, phone, email, password } = req.valid.body;
  const user = await User.create({
    name, email, phone: normalizePhone(phone), role: ROLES.GYM_OWNER, passwordHash: await bcrypt.hash(password, 12),
  });
  await record(req, 'OWNER_CREATED', 'User', user._id);
  ok(res, publicUser(user), { status: 201 });
}

export async function updateUser(req, res) {
  const { id } = req.valid.params;
  if (id === req.user.id) throw badRequest('You cannot change your own status');
  const { isActive } = req.valid.body;
  const user = await User.findByIdAndUpdate(
    id, { isActive, ...(!isActive && { refreshJtis: [] }) }, { new: true },
  );
  if (!user) throw notFound('User');
  await record(req, isActive ? 'USER_ENABLED' : 'USER_DISABLED', 'User', user._id);
  ok(res, publicUser(user));
}

export async function analytics(_req, res) {
  const now = new Date();
  // Today's date at the gym's offset (works on Node 20, unlike offset time zones in Intl).
  const [, sign, hh, mm] = env.GYM_UTC_OFFSET.match(/^([+-])(\d{2}):(\d{2})$/);
  const offsetMs = (sign === '-' ? -1 : 1) * (Number(hh) * 60 + Number(mm)) * 60_000;
  const today = toStartDate(new Date(now.getTime() + offsetMs).toISOString().slice(0, 10));
  const group = (Model, field, match = {}) =>
    Model.aggregate([{ $match: match }, { $group: { _id: `$${field}`, count: { $sum: 1 } } }])
      .then((rows) => Object.fromEntries(rows.map((r) => [r._id, r.count])));

  const [gyms, users, checkinsToday, activeMemberships, revenue] = await Promise.all([
    group(Gym, 'status'),
    group(User, 'role'),
    group(Checkin, 'result', { timestamp: { $gte: today } }),
    Membership.countDocuments({ status: MEMBERSHIP_STATUS.ACTIVE, startDate: { $lte: now }, endDate: { $gte: now } }),
    Membership.aggregate([{ $group: { _id: null, total: { $sum: '$amountPaid' } } }]),
  ]);
  ok(res, { gyms, users, checkinsToday, activeMemberships, totalCollected: revenue[0]?.total ?? 0 });
}

export async function createReader(req, res) {
  const { gymId, deviceId, label } = req.valid.body;
  if (!(await Gym.exists({ _id: gymId, status: GYM_STATUS.APPROVED }))) throw notFound('Approved gym');
  const apiKey = `pf_${crypto.randomBytes(32).toString('base64url')}`;
  const reader = await DoorReader.create({ gymId, deviceId, label, apiKeyHash: sha256(apiKey) });
  await record(req, 'READER_CREATED', 'DoorReader', reader._id, { gymId, deviceId });
  ok(res, { id: reader.id, gymId, deviceId, label, apiKey }, { status: 201 });
}
