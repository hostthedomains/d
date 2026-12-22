import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    gymId: { type: mongoose.Schema.Types.ObjectId, ref: 'Gym', required: true, index: true },
    deviceId: { type: String, required: true, unique: true },
    apiKeyHash: { type: String, required: true, unique: true, select: false },
    label: { type: String, required: true },
    status: { type: String, enum: ['ONLINE', 'OFFLINE'], default: 'OFFLINE' },
    lastSeenAt: Date,
  },
  { timestamps: true },
);

export const DoorReader = mongoose.model('DoorReader', schema);
