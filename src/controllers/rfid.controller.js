import * as rfid from '../services/rfid.service.js';
import * as audit from '../services/audit.service.js';
import { ok } from '../utils/apiResponse.js';

const record = (req, action, entity, doc) =>
  audit.log(req.user._id, req.user.role, action, entity, doc._id, req.valid.body);
const context = (req) => ({ ...req.valid.body, gymId: req.gym._id, ownerId: req.user._id });

export async function enrollStart(req, res) {
  const session = await rfid.startEnroll(context(req));
  await record(req, 'ENROLL_STARTED', 'EnrollSession', session);
  ok(res, session, { status: 201 });
}

export const enrollStatus = async (req, res) =>
  ok(res, await rfid.getSession(req.valid.params.sessionId, req.gym._id));

export async function enrollConfirm(req, res) {
  const card = await rfid.confirmAssign({ ...context(req), sessionId: req.valid.params.sessionId });
  await record(req, 'CARD_ASSIGNED', 'RfidCard', card);
  ok(res, card);
}

const cardAction = (fn, action) => async (req, res) => {
  const card = await fn(context(req));
  await record(req, action, 'RfidCard', card);
  ok(res, card);
};
export const assign = cardAction(rfid.manualAssign, 'CARD_ASSIGNED');
export const unassign = cardAction(rfid.unassign, 'CARD_UNASSIGNED');
export const block = cardAction(rfid.blockCard, 'CARD_BLOCKED');
