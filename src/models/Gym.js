import mongoose from 'mongoose';
import { GYM_STATUS } from '../utils/constants.js';

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    address: { type: String, required: true },
    city: { type: String, required: true, index: true },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point', required: true },
      coordinates: { type: [Number], required: true }, // [lng, lat]
    },
    facilities: { type: [String], default: [] },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    status: { type: String, enum: Object.values(GYM_STATUS), default: GYM_STATUS.PENDING, index: true },
  },
  { timestamps: true },
);
schema.index({ location: '2dsphere' });

export const Gym = mongoose.model('Gym', schema);
