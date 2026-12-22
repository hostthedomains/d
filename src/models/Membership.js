import mongoose from 'mongoose';
import { MEMBERSHIP_STATUS, PAYMENT_MODES } from '../utils/constants.js';

const ref = (name) => ({ type: mongoose.Schema.Types.ObjectId, ref: name, required: true });
const schema = new mongoose.Schema(
  {
    userId: ref('User'),
    gymId: ref('Gym'),
    planId: ref('Plan'),
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    status: { type: String, enum: Object.values(MEMBERSHIP_STATUS), default: MEMBERSHIP_STATUS.ACTIVE },
    amountPaid: { type: Number, required: true, min: 0 },
    paymentMode: { type: String, enum: PAYMENT_MODES, required: true },
    addedBy: ref('User'),
  },
  { timestamps: true },
);
schema.index({ userId: 1, gymId: 1, status: 1 });
schema.index({ gymId: 1, createdAt: -1 });
schema.index({ status: 1, endDate: 1 });

export const Membership = mongoose.model('Membership', schema);
