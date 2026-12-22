export const ROLES = Object.freeze({ ADMIN: 'ADMIN', GYM_OWNER: 'GYM_OWNER', USER: 'USER' });
export const GYM_STATUS = Object.freeze({ PENDING: 'PENDING', APPROVED: 'APPROVED', REJECTED: 'REJECTED' });
export const MEMBERSHIP_STATUS = Object.freeze({ ACTIVE: 'ACTIVE', EXPIRED: 'EXPIRED', CANCELLED: 'CANCELLED' });
export const PAYMENT_MODES = ['CASH', 'UPI', 'CARD', 'OFFLINE'];
export const CARD_STATUS = Object.freeze({ UNASSIGNED: 'UNASSIGNED', ACTIVE: 'ACTIVE', BLOCKED: 'BLOCKED', LOST: 'LOST' });
export const ENROLL_STATUS = Object.freeze({ WAITING: 'WAITING', CAPTURED: 'CAPTURED', ASSIGNED: 'ASSIGNED', EXPIRED: 'EXPIRED' });
export const METHODS = Object.freeze({ RFID: 'RFID', APP_QR: 'APP_QR' });
export const RESULTS = Object.freeze({ ALLOWED: 'ALLOWED', DENIED: 'DENIED' });

export const REASONS = Object.freeze({
  UNKNOWN_CARD: 'Card is not registered',
  CARD_BLOCKED: 'Card is blocked',
  CARD_LOST: 'Card was reported lost',
  CARD_UNASSIGNED: 'Card is not assigned to a member',
  NO_MEMBERSHIP: 'No membership at this gym',
  MEMBERSHIP_EXPIRED: 'Membership has expired',
  MEMBERSHIP_NOT_STARTED: 'Membership has not started yet',
  WRONG_GYM: 'Card belongs to another gym',
  INVALID_DEVICE: 'Unrecognised door reader',
  ALREADY_INSIDE: 'Entry was already recorded a few minutes ago',
  GYM_NOT_APPROVED: 'Gym is not approved',
  USER_INACTIVE: 'Account is disabled',
  QR_INVALID: 'QR code is not valid',
  QR_EXPIRED: 'QR code has expired',
  QR_USED: 'QR code was already used',
});

export const ENROLL_TTL_SECONDS = 120;
export const QR_TTL_SECONDS = 60;
export const READER_OFFLINE_AFTER_MS = 2 * 60 * 1000;
