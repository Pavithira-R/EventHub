import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createBookingReference } from '../src/lib/bookingReference';

describe('createBookingReference', () => {
  it('has six digits after the prefix', async () => {
    assert.match(await createBookingReference(async () => false), /^EH-BK-\d{6}$/);
  });

  it('tries again when a reference is already in use', async () => {
    const tried: string[] = [];

    const reference = await createBookingReference(async (candidate) => {
      tried.push(candidate);
      return tried.length < 3;
    });

    assert.equal(tried.length, 3);
    assert.equal(reference, tried[2]);
  });

  it('stops when no free reference can be found', async () => {
    await assert.rejects(createBookingReference(async () => true), /unique booking reference/);
  });
});
