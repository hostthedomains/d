import { Membership } from '../models/Membership.js';
import * as service from '../services/membership.service.js';
import * as audit from '../services/audit.service.js';
import { notFound, ok } from '../utils/apiResponse.js';
import { pageMeta, paginate, publicUser } from '../utils/helpers.js';
import { MEMBERSHIP_STATUS as ST } from '../utils/constants.js';

const view = (m) => ({ ...m.toObject(), status: service.effectiveStatus(m) });

export async function add(req, res) {
  const { user, membership, temporaryPassword } = await service.createMembership({
    gymId: req.gym._id, ownerId: req.user._id, data: req.valid.body,
  });
  await audit.log(req.user._id, req.user.role, 'MEMBER_ADDED', 'Membership', membership._id, { userId: user._id });
  // For an existing account, return only what the owner typed plus the id.
  const member = temporaryPassword
    ? publicUser(user)
    : { id: user.id, phone: user.phone, name: user.name };
  ok(res, { member, membership, temporaryPassword }, { status: 201 });
}

export async function list(req, res) {
  const { status } = req.valid.query;
  const now = new Date();
  const filter = { gymId: req.gym._id };
  if (status === ST.ACTIVE) Object.assign(filter, { status, endDate: { $gte: now } });
  else if (status === ST.EXPIRED) filter.$or = [{ status }, { status: ST.ACTIVE, endDate: { $lt: now } }];
  else if (status) filter.status = status;

  const { skip, limit } = paginate(req.valid.query);
  const [items, total] = await Promise.all([
    Membership.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit)
      .populate('userId', 'name phone').populate('planId', 'name durationDays price'),
    Membership.countDocuments(filter),
  ]);
  ok(res, items.map(view), { meta: pageMeta(req.valid.query, total) });
}

export async function update(req, res) {
  const membership = await Membership.findOne({ _id: req.valid.params.membershipId, gymId: req.gym._id });
  if (!membership) throw notFound('Membership');
  const data = req.valid.body;
  let result;
  if (data.action === 'cancel') result = await service.cancelMembership(membership);
  else if (data.action === 'extend') result = await service.extendMembership({ membership, data });
  else result = await service.renewMembership({ membership, ownerId: req.user._id, data });
  await audit.log(req.user._id, req.user.role, `MEMBERSHIP_${data.action.toUpperCase()}`, 'Membership', result._id, data);
  ok(res, view(result));
}
