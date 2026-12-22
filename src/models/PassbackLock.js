import mongoose from 'mongoose';

// One row per (user, gym). Claimed atomically so two simultaneous taps cannot both pass.
const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true },
  gymId: { type: mongoose.Schema.Types.ObjectId, required: true },
  until: { type: Date, required: true },
});
schema.index({ userId: 1, gymId: 1 }, { unique: true });
schema.index({ until: 1 }, { expireAfterSeconds: 0 });

export const PassbackLock = mongoose.model('PassbackLock', schema);
