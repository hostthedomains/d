import { z } from 'zod';
import { GYM_STATUS, MEMBERSHIP_STATUS, PAYMENT_MODES, RESULTS, ROLES } from '../utils/constants.js';

const id = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const phone = z.string().trim().regex(/^\+?[\d\s()-]{10,18}$/, 'Invalid phone');
const password = z.string().min(8).max(72);
const name = z.string().trim().min(2).max(100);
const date = z.union([z.iso.date(), z.iso.datetime({ offset: true })]);
const money = z.number().min(0);
const cardUid = z.string().trim().regex(/^[0-9a-fA-F:\s-]{4,40}$/, 'cardUid must be hexadecimal');
const paging = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};
const payment = { amountPaid: money, paymentMode: z.enum(PAYMENT_MODES) };

export const idParam = z.object({ id });
export const membershipParam = z.object({ membershipId: id });
export const sessionParam = z.object({ sessionId: id });
export const pageQuery = z.object(paging);

export const register = z.object({ name, phone, password, email: z.email().optional() });
export const login = z.object({ phone, password });
export const refresh = z.object({ refreshToken: z.string().min(1) });
export const changePassword = z.object({ currentPassword: z.string().min(1), newPassword: password });

export const createOwner = register;
export const updateUser = z.object({ isActive: z.boolean() });
export const gymListQuery = z.object({ ...paging, status: z.enum(Object.values(GYM_STATUS)).optional() });
export const userListQuery = z.object({ ...paging, role: z.enum(Object.values(ROLES)).optional() });
export const createReader = z.object({ gymId: id, deviceId: z.string().trim().min(3).max(64), label: name });

export const gym = z.object({
  name,
  address: z.string().trim().min(5).max(300),
  city: z.string().trim().min(2).max(80),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  facilities: z.array(z.string().trim().toLowerCase().min(1).max(40)).max(30).default([]),
});
export const discoverQuery = z
  .object({
    ...paging,
    lat: z.coerce.number().min(-90).max(90).optional(),
    lng: z.coerce.number().min(-180).max(180).optional(),
    radiusKm: z.coerce.number().positive().max(100).default(10),
    city: z.string().trim().max(80).optional(),
    maxPrice: z.coerce.number().min(0).optional(),
    facilities: z.string().max(300).optional(),
  })
  .refine((q) => (q.lat === undefined) === (q.lng === undefined), { message: 'lat and lng go together' });

const planFields = { name, durationDays: z.number().int().min(1).max(3650), price: money };
export const createPlan = z.object(planFields);
export const updatePlan = z.object({ ...planFields, isActive: z.boolean() }).partial();
export const planQuery = z.object({ gymId: id.optional() });

export const addMember = z.object({ name, phone, planId: id, startDate: date, endDate: date.optional(), ...payment });
export const memberQuery = z.object({ ...paging, status: z.enum(Object.values(MEMBERSHIP_STATUS)).optional() });
export const updateMember = z.discriminatedUnion('action', [
  z.object({ action: z.literal('extend'), endDate: date, amountPaid: money.optional() }),
  z.object({ action: z.literal('cancel') }),
  z.object({
    action: z.literal('renew'),
    planId: id.optional(),
    startDate: date.optional(),
    endDate: date.optional(),
    ...payment,
  }),
]);

export const enrollStart = z.object({ readerId: id, targetUserId: id });
export const assign = z.object({ cardUid, userId: id });
export const cardOnly = z.object({ cardUid });
export const reportLost = z.object({ cardId: id.optional() });

export const checkinQuery = z.object({
  ...paging,
  gymId: id.optional(),
  from: date.optional(),
  to: date.optional(),
  result: z.enum(Object.values(RESULTS)).optional(),
});

export const verifyAccess = z.object({ cardUid, gymId: id, readerId: id });
export const readerRef = z.object({ readerId: id, gymId: id });
export const verifyQr = z.object({ qrToken: z.string().min(1).max(1000), gymId: id });
export const syncLogs = z.object({
  readerId: id,
  gymId: id,
  logs: z
    .array(
      z.object({
        eventId: z.string().min(1).max(64),
        cardUid,
        result: z.enum(Object.values(RESULTS)),
        reason: z.string().max(40).nullish(),
        timestamp: z.iso.datetime({ offset: true }),
      }),
    )
    .min(1)
    .max(500),
});
