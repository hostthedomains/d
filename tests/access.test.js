import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import { addMember, api, clearDb, createGym, day, startDb, stopDb, tap } from './helpers.js';
import { Checkin } from '../src/models/Checkin.js';
import { signQrToken } from '../src/utils/generateTokens.js';

beforeAll(startDb);
afterAll(stopDb);
beforeEach(clearDb);

const UID = 'AABBCCDD';
async function memberWithCard(over) {
  const g = await createGym();
  const added = await addMember(g, over);
  const userId = added.body.data.member.id;
  await api().post('/api/v1/rfid/assign').set(g.owner.auth).send({ cardUid: UID, userId }).expect(200);
  return { g, userId };
}

describe('verify-access', () => {
  test('ALLOWED, then ALREADY_INSIDE', async () => {
    const { g } = await memberWithCard();
    expect((await tap(g, UID)).body.data).toMatchObject({ access: true, action: 'OPEN_DOOR', durationMs: 3000 });
    expect((await tap(g, UID)).body.data).toMatchObject({ access: false, reason: 'ALREADY_INSIDE' });
    expect(await Checkin.countDocuments()).toBe(2);
  });

  test('simultaneous taps open the door only once', async () => {
    const { g } = await memberWithCard();
    const results = await Promise.all([tap(g, UID), tap(g, UID)]);
    expect(results.filter((r) => r.body.data.access)).toHaveLength(1);
  });

  test('MEMBERSHIP_EXPIRED', async () => {
    const { g } = await memberWithCard({ startDate: day(-40), endDate: day(-10) });
    expect((await tap(g, UID)).body.data.reason).toBe('MEMBERSHIP_EXPIRED');
  });

  test('WRONG_GYM', async () => {
    await memberWithCard();
    const other = await createGym();
    expect((await tap(other, UID)).body.data.reason).toBe('WRONG_GYM');
  });

  test('unknown card and invalid device', async () => {
    const g = await createGym();
    expect((await tap(g, '01020304')).body.data.reason).toBe('UNKNOWN_CARD');
    const bad = await tap({ ...g, apiKey: 'nope' }, '01020304');
    expect(bad.status).toBe(401);
    expect(bad.body.error.code).toBe('INVALID_DEVICE');
  });

  test('QR token is single-use', async () => {
    const { g, userId } = await memberWithCard();
    const qrToken = signQrToken(userId);
    const scan = () => api().post('/api/v1/access/verify-qr').set('X-Device-Key', g.apiKey)
      .send({ qrToken, gymId: g.gym.id });
    expect((await scan()).body.data.access).toBe(true);
    expect((await scan()).body.data.reason).toBe('QR_USED');
  });
});
