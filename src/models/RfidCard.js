import mongoose from 'mongoose';
import { CARD_STATUS } from '../utils/constants.js';

const { ObjectId } = mongoose.Schema.Types;
const schema = new mongoose.Schema(
  {
    cardUid: { type: String, required: true, unique: true },
    userId: { type: ObjectId, ref: 'User', default: null, index: true },
    gymId: { type: ObjectId, ref: 'Gym', required: true, index: true },
    status: { type: String, enum: Object.values(CARD_STATUS), default: CARD_STATUS.UNASSIGNED },
    assignedAt: Date,
    assignedBy: { type: ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

export const RfidCard = mongoose.model('RfidCard', schema);
