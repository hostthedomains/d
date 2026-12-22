import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

export async function connectDb(uri = env.MONGODB_URI) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  // Unique indexes enforce single-use QR, anti-passback and enrolment rules,
  // so they must exist before the app serves traffic.
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  logger.info('MongoDB connected');
}

export const disconnectDb = () => mongoose.disconnect();
