import crypto from 'node:crypto';
import { env } from '../config/env.js';

export const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');

export function normalizePhone(raw) {
  const s = String(raw).replace(/[\s()-]/g, '');
  return /^\d{10}$/.test(s) ? `${env.DEFAULT_COUNTRY_CODE}${s}` : s;
}

export const normalizeUid = (raw) => String(raw).replace(/[\s:-]/g, '').toUpperCase();

const isDateOnly = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s);
export const toStartDate = (s) => new Date(isDateOnly(s) ? `${s}T00:00:00.000${env.GYM_UTC_OFFSET}` : s);
export const toEndDate = (s) => new Date(isDateOnly(s) ? `${s}T23:59:59.999${env.GYM_UTC_OFFSET}` : s);

export const paginate = ({ page, limit }) => ({ skip: (page - 1) * limit, limit });
export const pageMeta = ({ page, limit }, total) => ({ page, limit, total, pages: Math.ceil(total / limit) });

export function publicUser(u) {
  return { id: String(u._id), name: u.name, phone: u.phone, email: u.email, role: u.role, gymId: u.gymId, isActive: u.isActive };
}
