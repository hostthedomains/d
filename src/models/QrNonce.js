import mongoose from 'mongoose';

// Records consumed QR token ids; the unique index makes each token single-use.
const schema = new mongoose.Schema({
  jti: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true },
});
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 60 });

export const QrNonce = mongoose.model('QrNonce', schema);
