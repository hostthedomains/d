import { Plan } from '../models/Plan.js';
import { Gym } from '../models/Gym.js';
import * as audit from '../services/audit.service.js';
import { badRequest, notFound, ok } from '../utils/apiResponse.js';
import { ROLES } from '../utils/constants.js';

export async function create(req, res) {
  const plan = await Plan.create({ ...req.valid.body, gymId: req.gym._id });
  await audit.log(req.user._id, req.user.role, 'PLAN_CREATED', 'Plan', plan._id);
  ok(res, plan, { status: 201 });
}

export async function list(req, res) {
  let { gymId } = req.valid.query;
  const own = req.user.role === ROLES.GYM_OWNER ? await Gym.findOne({ ownerId: req.user._id }) : null;
  gymId ??= own?.id;
  if (!gymId) throw badRequest('gymId is required');

  const privileged = req.user.role === ROLES.ADMIN || own?.id === gymId;
  if (!privileged && !(await Gym.exists({ _id: gymId, status: 'APPROVED' }))) throw notFound('Gym');
  ok(res, await Plan.find({ gymId, ...(!privileged && { isActive: true }) }).sort({ price: 1 }));
}

export async function update(req, res) {
  const plan = await Plan.findOneAndUpdate(
    { _id: req.valid.params.id, gymId: req.gym._id }, req.valid.body, { new: true, runValidators: true },
  );
  if (!plan) throw notFound('Plan');
  await audit.log(req.user._id, req.user.role, 'PLAN_UPDATED', 'Plan', plan._id, req.valid.body);
  ok(res, plan);
}
