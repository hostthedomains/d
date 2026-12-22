import { Checkin } from '../models/Checkin.js';
import { Gym } from '../models/Gym.js';
import { forbidden, ok } from '../utils/apiResponse.js';
import { pageMeta, paginate, toEndDate, toStartDate } from '../utils/helpers.js';
import { ROLES } from '../utils/constants.js';

export async function list(req, res) {
  const { gymId, from, to, result } = req.valid.query;
  const filter = {};
  if (req.user.role === ROLES.GYM_OWNER) {
    const gym = await Gym.findOne({ ownerId: req.user._id });
    if (!gym || (gymId && gymId !== gym.id)) throw forbidden('You can only view your own gym');
    filter.gymId = gym._id;
  } else if (gymId) filter.gymId = gymId;

  if (from || to) {
    filter.timestamp = { ...(from && { $gte: toStartDate(from) }), ...(to && { $lte: toEndDate(to) }) };
  }
  if (result) filter.result = result;

  const { skip, limit } = paginate(req.valid.query);
  const [items, total] = await Promise.all([
    Checkin.find(filter).sort({ timestamp: -1 }).skip(skip).limit(limit).populate('userId', 'name phone'),
    Checkin.countDocuments(filter),
  ]);
  ok(res, items, { meta: pageMeta(req.valid.query, total) });
}
