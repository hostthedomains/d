import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { app } from '../src/app.js';
import { connectDb } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { Gym } from '../src/models/Gym.js';
import { Plan } from '../src/models/Plan.js';
import { DoorReader } from '../src/models/DoorReader.js';
import { signAccessToken } from '../src/utils/generateTokens.js';
import { sha256 } from '../src/utils/helpers.js';

let server;
export const api = () => request(app);

export async function startDb() {
  server = await MongoMemoryServer.create();
  await connectDb(server.getUri());
}
export async function stopDb() {
  await mongoose.disconnect();
  await server?.stop();
}
export const clearDb = () => Promise.all(Object.values(mongoose.models).map((m) => m.deleteMany({})));

let seq = 0;
export async function createUser(role = 'USER') {
  seq += 1;
  const user = await User.create({
    name: `${role} ${seq}`,
    phone: `+91900000${String(seq).padStart(4, '0')}`,
    role,
    passwordHash: await bcrypt.hash('password123', 4),
  });
  return { user, auth: { Authorization: `Bearer ${signAccessToken(user)}` } };
}

export async function createGym() {
  const owner = await createUser('GYM_OWNER');
  const gym = await Gym.create({
    name: `Gym ${seq}`,
    address: '1 Test Road',
    city: 'Kochi',
    location: { coordinates: [76.27, 9.93] },
    ownerId: owner.user._id,
    status: 'APPROVED',
  });
  const plan = await Plan.create({ gymId: gym._id, name: 'Monthly', durationDays: 30, price: 1000 });
  const apiKey = crypto.randomBytes(32).toString('hex');
  const reader = await DoorReader.create({
    gymId: gym._id, deviceId: `dev-${seq}`, label: 'Door', apiKeyHash: sha256(apiKey),
  });
  return { owner, gym, plan, reader, apiKey };
}

export const day = (offset) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

export const addMember = (g, over = {}) =>
  api().post('/api/v1/members').set(g.owner.auth).send({
    name: 'Test Member',
    phone: '9876543210',
    planId: g.plan.id,
    startDate: day(-1),
    endDate: day(30),
    amountPaid: 1000,
    paymentMode: 'UPI',
    ...over,
  });

export const tap = (g, cardUid) =>
  api().post('/api/v1/hardware/verify-access').set('X-Device-Key', g.apiKey)
    .send({ cardUid, gymId: g.gym.id, readerId: g.reader.id });
