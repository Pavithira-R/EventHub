/**
 * Integration tests for login tokens, sent through the real API routes.
 *
 * They run against the database in DATABASE_URL and remove their own user.
 */
import './setup';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import jwt from 'jsonwebtoken';
import { prisma } from '../src/lib/prisma';
import app from '../src/server';

const email = `test-${Date.now()}-auth@example.com`;
const password = 'correct-password';

let server: Server;
let baseUrl: string;
let userId: string;
let token: string;

const post = (path: string, body: object) =>
  fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

const getProfile = (headers: Record<string, string> = {}) =>
  fetch(`${baseUrl}/auth/profile`, { headers });

const withToken = (value: string) => getProfile({ Authorization: `Bearer ${value}` });

describe('Login tokens', () => {
  before(async () => {
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;

    const response = await post('/auth/register', { name: 'Test User', email, password });
    assert.equal(response.status, 201);
    const { data } = await response.json();
    userId = data.user.id;
    token = data.token;
  });

  after(async () => {
    await prisma.user.deleteMany({ where: { email } });
    await prisma.$disconnect();
    server.closeAllConnections();
    server.close();
  });

  it('accepts the token given at registration', async () => {
    const response = await withToken(token);

    assert.equal(response.status, 200);
    assert.equal((await response.json()).data.email, email);
  });

  it('accepts the token given at login', async () => {
    const login = await (await post('/auth/login', { email, password })).json();

    const response = await withToken(login.data.token);

    assert.equal(response.status, 200);
    assert.equal((await response.json()).data.id, userId);
  });

  it('refuses a request without a token', async () => {
    assert.equal((await getProfile()).status, 401);
  });

  it('refuses a malformed token', async () => {
    assert.equal((await withToken('not-a-token')).status, 401);
  });

  it('refuses a token built from a known user id', async () => {
    const forged = `eh_token_${userId}_${Buffer.from(email).toString('base64')}`;

    assert.equal((await withToken(forged)).status, 401);
  });

  it('refuses a token signed with a different secret', async () => {
    const forged = jwt.sign({}, 'another-secret', { subject: userId });

    assert.equal((await withToken(forged)).status, 401);
  });

  it('refuses an expired token', async () => {
    const expired = jwt.sign({}, process.env.JWT_SECRET!, { subject: userId, expiresIn: -1 });

    assert.equal((await withToken(expired)).status, 401);
  });

  it('refuses a valid token for a user that does not exist', async () => {
    const orphan = jwt.sign({}, process.env.JWT_SECRET!, { subject: 'deleted-user' });

    assert.equal((await withToken(orphan)).status, 401);
  });

  it('does not log anyone in from user id or email headers', async () => {
    assert.equal((await getProfile({ 'x-user-id': userId })).status, 401);
    assert.equal((await getProfile({ 'x-user-email': email })).status, 401);
  });
});
