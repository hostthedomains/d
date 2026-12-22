import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import { addMember, api, clearDb, createGym, startDb, stopDb, tap } from './helpers.js';

beforeAll(startDb);
afterAll(stopDb);
beforeEach(clearDb);

describe('RFID enrolment', () => {
  test('start, tap, confirm, then the card opens the door', async () => {
    const g = await createGym();
    const added = await addMember(g);
    const start = await api().post('/api/v1/rfid/enroll/start').set(g.owner.auth)
      .send({ readerId: g.reader.id, targetUserId: added.body.data.member.id });
    expect(start.status).toBe(201);
    const id = start.body.data._id;

    const captured = await tap(g, '04:a1:b2:c3');
    expect(captured.body.data.action).toBe('ENROLL_PENDING');
    const poll = await api().get(`/api/v1/rfid/enroll/${id}`).set(g.owner.auth);
    expect(poll.body.data).toMatchObject({ status: 'CAPTURED', capturedUid: '04A1B2C3' });

    const confirm = await api().post(`/api/v1/rfid/enroll/${id}/confirm`).set(g.owner.auth);
    expect(confirm.body.data.status).toBe('ACTIVE');
    expect((await tap(g, '04A1B2C3')).body.data.access).toBe(true);
    expect((await api().post(`/api/v1/rfid/enroll/${id}/confirm`).set(g.owner.auth)).status).toBe(400);
  });
});
