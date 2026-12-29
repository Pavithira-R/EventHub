/**
 * Integration tests for optional phone numbers.
 *
 * They run against the database in DATABASE_URL and remove their own users.
 */
import './setup';
import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';
import { prisma } from '../src/lib/prisma';
import { AuthService } from '../src/services/authService';

const runId = `test-${Date.now()}-profile`;

const register = (label: string, phone?: string) =>
  AuthService.register({
    name: 'Test User',
    email: `${runId}-${label}@example.com`,
    password: 'secret12',
    phone,
  });

describe('Phone number', () => {
  after(async () => {
    await prisma.user.deleteMany({ where: { email: { startsWith: runId } } });
    await prisma.$disconnect();
  });

  it('stays empty when none is given at registration', async () => {
    const { user } = await register('without');

    assert.equal(user.phone, null);
  });

  it('can be removed from a profile', async () => {
    const { user } = await register('remove', '+94 77 123 4567');

    const updated = await AuthService.updateProfile(user.id, { phone: '' });

    assert.equal(updated.phone, null);
  });

  it('is kept when other details are changed', async () => {
    const { user } = await register('keep', '+94 77 123 4567');

    const updated = await AuthService.updateProfile(user.id, { name: 'New Name' });

    assert.equal(updated.phone, '+94 77 123 4567');
  });
});
