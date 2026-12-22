import { Gym } from '../models/Gym.js';
import { User } from '../models/User.js';
import { Plan } from '../models/Plan.js';
import { DoorReader } from '../models/DoorReader.js';
import * as audit from '../services/audit.service.js';
import { ok } from '../utils/apiResponse.js';
import { pageMeta, paginate } from '../utils/helpers.js';
import { GYM_STATUS, READER_OFFLINE_AFTER_MS } from '../utils/constants.js';

export async function upsertGym(req, res) {
  const { lat, lng, ...fields } = req.valid.body;
  const data = { ...fields, location: { type: 'Point', coordinates: [lng, lat] } };
  let gym = await Gym.findOne({ ownerId: req.user._id });
  const created = !gym;
  if (created) gym = new Gym({ ...data, ownerId: req.user._id });
  else {
    gym.set(data);
    if (gym.status === GYM_STATUS.REJECTED) gym.status = GYM_STATUS.PENDING;
  }
  await gym.save();
  await User.updateOne({ _id: req.user._id }, { gymId: gym._id });
  await audit.log(req.user._id, req.user.role, created ? 'GYM_CREATED' : 'GYM_UPDATED', 'Gym', gym._id);
  ok(res, gym, { status: created ? 201 : 200 });
}

export const myGym = (req, res) => ok(res, req.gym);

export async function readers(req, res) {
  const items = await DoorReader.find({ gymId: req.gym._id }).lean();
  const cutoff = Date.now() - READER_OFFLINE_AFTER_MS;
  ok(res, items.map((r) => ({ ...r, status: r.lastSeenAt?.getTime() > cutoff ? 'ONLINE' : 'OFFLINE' })));
}

export async function discover(req, res) {
  const q = req.valid.query;
  const filter = { status: GYM_STATUS.APPROVED };
  // Exact, case-insensitive city match; input is escaped before building the regex.
  if (q.city) filter.city = new RegExp(`^${q.city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
  if (q.facilities) filter.facilities = { $all: q.facilities.split(',').map((f) => f.trim().toLowerCase()) };
  if (q.maxPrice !== undefined) {
    filter._id = { $in: await Plan.distinct('gymId', { isActive: true, price: { $lte: q.maxPrice } }) };
  }

  const { skip, limit } = paginate(q);
  const geo = q.lat !== undefined;
  const center = [q.lng, q.lat];
  // $near cannot be counted, so the count uses the equivalent $geoWithin circle.
  const countFilter = geo
    ? { ...filter, location: { $geoWithin: { $centerSphere: [center, q.radiusKm / 6378.1] } } }
    : filter;
  const findFilter = geo
    ? { ...filter, location: { $near: { $geometry: { type: 'Point', coordinates: center }, $maxDistance: q.radiusKm * 1000 } } }
    : filter;
  const [items, total] = await Promise.all([
    Gym.find(findFilter).select('name address city location facilities').skip(skip).limit(limit),
    Gym.countDocuments(countFilter),
  ]);
  ok(res, items, { meta: pageMeta(q, total) });
}
