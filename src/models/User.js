import mongoose from 'mongoose';
import { ROLES } from '../utils/constants.js';

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, unique: true },
    email: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: Object.values(ROLES), default: ROLES.USER, index: true },
    gymId: { type: mongoose.Schema.Types.ObjectId, ref: 'Gym', default: null },
    isActive: { type: Boolean, default: true },
    refreshJtis: { type: [String], default: [], select: false },
  },
  { timestamps: true },
);

export const User = mongoose.model('User', schema);
