import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import { api, clearDb, startDb, stopDb } from './helpers.js';

beforeAll(startDb);
afterAll(stopDb);
beforeEach(clearDb);

const account = { name: 'Asha', phone: '9876500000', password: 'password123' };

describe('auth', () => {
  test('register, login and read profile', async () => {
    const reg = await api().post('/api/v1/auth/register').send({ ...account, role: 'ADMIN' });
    expect(reg.status).toBe(201);
    expect(reg.body.data.user.role).toBe('USER'); // role cannot be chosen by the client

    const login = await api().post('/api/v1/auth/login').send({ phone: '+919876500000', password: account.password });
    expect(login.status).toBe(200);
    const me = await api().get('/api/v1/auth/me').set('Authorization', `Bearer ${login.body.data.accessToken}`);
    expect(me.body.data.name).toBe('Asha');
  });

  test('rejects duplicates, bad passwords and bad input', async () => {
    await api().post('/api/v1/auth/register').send(account);
    expect((await api().post('/api/v1/auth/register').send(account)).status).toBe(409);
    expect((await api().post('/api/v1/auth/login').send({ phone: account.phone, password: 'wrongpass1' })).status).toBe(401);
    expect((await api().post('/api/v1/auth/register').send({ phone: 'x' })).status).toBe(422);
  });

  test('refresh tokens work only once', async () => {
    const { body } = await api().post('/api/v1/auth/register').send(account);
    const { refreshToken } = body.data;
    expect((await api().post('/api/v1/auth/refresh').send({ refreshToken })).status).toBe(200);
    expect((await api().post('/api/v1/auth/refresh').send({ refreshToken })).status).toBe(401);
  });
});
