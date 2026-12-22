import mongoose from 'mongoose';
import { METHODS, RESULTS } from '../utils/constants.js';

const { ObjectId } = mongoose.Schema.Types;
const schema = new mongoose.Schema(
  {
    userId: { type: ObjectId, ref: 'User', default: null },
    gymId: { type: ObjectId, ref: 'Gym', required: true },
    membershipId: { type: ObjectId, ref: 'Membership', default: null },
    readerId: { type: ObjectId, ref: 'DoorReader', default: null },
    cardUid: { type: String, default: null },
    method: { type: String, enum: Object.values(METHODS), required: true },
    result: { type: String, enum: Object.values(RESULTS), required: true },
    reason: { type: String, default: null },
    timestamp: { type: Date, default: Date.now, index: true },
    offline: { type: Boolean, default: false },
    eventId: String, // device-generated id, makes offline uploads idempotent
  },
  { timestamps: true },
);
schema.index({ gymId: 1, timestamp: -1 });
schema.index({ userId: 1, timestamp: -1 });
schema.index({ readerId: 1, eventId: 1 }, { unique: true, partialFilterExpression: { eventId: { $type: 'string' } } });

export const Checkin = mongoose.model('Checkin', schema);
