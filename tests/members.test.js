import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import { addMember, clearDb, createGym, createUser, startDb, stopDb, api } from './helpers.js';

beforeAll(startDb);
afterAll(stopDb);
beforeEach(clearDb);

describe('member creation', () => {
  test('creates account and membership with a one-time password', async () => {
    const g = await createGym();
    const res = await addMember(g);
    expect(res.status).toBe(201);
    expect(res.body.data.temporaryPassword).toEqual(expect.any(String));
    const login = await api().post('/api/v1/auth/login')
      .send({ phone: '9876543210', password: res.body.data.temporaryPassword });
    expect(login.status).toBe(200);
  });

  test('refuses overlapping memberships', async () => {
    const g = await createGym();
    await addMember(g);
    expect((await addMember(g)).status).toBe(409);
  });

  test("cannot use another gym's plan, and members cannot add members", async () => {
    const a = await createGym();
    const b = await createGym();
    expect((await addMember(a, { planId: b.plan.id })).status).toBe(404);
    const member = await createUser();
    expect((await addMember({ ...a, owner: member })).status).toBe(403);
  });
});
