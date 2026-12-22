import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { env } from '../src/config/env.js';
import { connectDb, disconnectDb } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { Gym } from '../src/models/Gym.js';
import { Plan } from '../src/models/Plan.js';
import { DoorReader } from '../src/models/DoorReader.js';
import { sha256 } from '../src/utils/helpers.js';

if (env.NODE_ENV === 'production') throw new Error('Refusing to seed a production environment');

const password = process.env.SEED_PASSWORD || crypto.randomBytes(9).toString('base64url');
await connectDb();
const passwordHash = await bcrypt.hash(password, 12);

async function upsert(Model, key, data) {
  return (await Model.findOne(key)) ?? Model.create({ ...key, ...data });
}

const admin = await upsert(User, { phone: '+919000000001' }, { name: 'Admin', role: 'ADMIN', passwordHash });
const owner = await upsert(User, { phone: '+919000000002' }, { name: 'Owner', role: 'GYM_OWNER', passwordHash });
const member = await upsert(User, { phone: '+919000000003' }, { name: 'Member', role: 'USER', passwordHash });
const gym = await upsert(Gym, { ownerId: owner._id }, {
  name: 'PandaFit Central',
  address: '1 Main Road',
  city: 'Kozhikode',
  location: { type: 'Point', coordinates: [75.7804, 11.2588] },
  facilities: ['cardio', 'weights'],
  status: 'APPROVED',
});
await User.updateOne({ _id: owner._id }, { gymId: gym._id });
const plan = await upsert(Plan, { gymId: gym._id, name: 'Monthly' }, { durationDays: 30, price: 1200 });

// The key cannot be recovered, so each seed run issues a new one.
const apiKey = `pf_${crypto.randomBytes(32).toString('base64url')}`;
const reader = await DoorReader.findOneAndUpdate(
  { deviceId: 'SEED-READER-1' },
  { $set: { gymId: gym._id, label: 'Front door', apiKeyHash: sha256(apiKey) } },
  { upsert: true, new: true },
);

console.log({
  password: `${password} (applies to accounts created by this run)`,
  phones: { admin: admin.phone, owner: owner.phone, member: member.phone },
  gymId: gym.id,
  planId: plan.id,
  readerId: reader.id,
  apiKey,
});
await disconnectDb();
