import mongoose from 'mongoose';
import { ENROLL_STATUS } from '../utils/constants.js';

const ref = (name) => ({ type: mongoose.Schema.Types.ObjectId, ref: name, required: true });
const schema = new mongoose.Schema(
  {
    gymId: ref('Gym'),
    readerId: ref('DoorReader'),
    ownerId: ref('User'),
    targetUserId: ref('User'),
    status: { type: String, enum: Object.values(ENROLL_STATUS), default: ENROLL_STATUS.WAITING },
    capturedUid: { type: String, default: null },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);
// expiresAt is 120s after creation. Documents are purged 10 minutes later so
// the owner's UI can still read an EXPIRED status.
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 600 });
schema.index({ readerId: 1 }, { unique: true, partialFilterExpression: { status: 'WAITING' } });

export const EnrollSession = mongoose.model('EnrollSession', schema);
