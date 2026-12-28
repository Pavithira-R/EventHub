/**
 * Integration tests for seat handling in BookingService.
 *
 * They run against the database in DATABASE_URL. Each run creates its own
 * organizer, attendee and events, and removes them again afterwards.
 */
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import type { User } from '@prisma/client';
import { prisma } from '../src/lib/prisma';
import { BookingService } from '../src/services/bookingService';
import type { SafeUser } from '../src/types';

const PARALLEL_REQUESTS = 6;
const runId = `test-${Date.now()}`;

let organizer: User;
let attendee: User;

const createUser = (role: string) =>
  prisma.user.create({
    data: {
      name: `Test ${role}`,
      email: `${runId}-${role}@example.com`,
      password: 'not-a-real-hash',
      role,
    },
  });

const createEvent = (seats: number, price = 0) =>
  prisma.event.create({
    data: {
      title: runId,
      image: '',
      description: 'Created by an automated test',
      date: 'Dec 01, 2027',
      time: '10:00 AM',
      location: 'Test Hall',
      category: 'Technology',
      price,
      totalSeats: seats,
      availableSeats: seats,
      organizerId: organizer.id,
    },
  });

const seatsLeft = async (eventId: string) =>
  (await prisma.event.findUniqueOrThrow({ where: { id: eventId } })).availableSeats;

const book = (eventId: string, ticketsCount: number) =>
  BookingService.createBooking({ eventId, ticketsCount }, attendee as unknown as SafeUser);

const cancel = (bookingId: string) =>
  BookingService.cancelBooking(bookingId, attendee as unknown as SafeUser);

/** Runs the same action several times at once and splits the outcomes. */
const runInParallel = async <T>(action: () => Promise<T>) => {
  const results = await Promise.allSettled(Array.from({ length: PARALLEL_REQUESTS }, action));
  return {
    succeeded: results.filter((r) => r.status === 'fulfilled').length,
    errors: results.flatMap((r) => (r.status === 'rejected' ? [r.reason] : [])),
  };
};

describe('BookingService seat handling', () => {
  before(async () => {
    organizer = await createUser('organizer');
    attendee = await createUser('student');

    // Open several connections first, so parallel requests really do overlap.
    await Promise.all(
      Array.from({ length: PARALLEL_REQUESTS }, () => prisma.$executeRaw`SELECT pg_sleep(0.2)`)
    );
  });

  after(async () => {
    // Events and bookings are removed with their users by cascading deletes.
    await prisma.user.deleteMany({ where: { email: { startsWith: runId } } });
    await prisma.$disconnect();
  });

  it('takes the booked seats and calculates the total price', async () => {
    const event = await createEvent(10, 250);

    const booking = await book(event.id, 3);

    assert.equal(booking.totalAmount, 750);
    assert.equal(booking.status, 'confirmed');
    assert.equal(await seatsLeft(event.id), 7);
  });

  it('rejects a booking for more seats than are left', async () => {
    const event = await createEvent(2);

    await assert.rejects(book(event.id, 3), {
      status: 400,
      message: 'Not enough available seats. Only 2 seat(s) remaining.',
    });
    assert.equal(await seatsLeft(event.id), 2);
  });

  it('gives the last seat to only one of several simultaneous bookings', async () => {
    const event = await createEvent(1);

    const { succeeded, errors } = await runInParallel(() => book(event.id, 1));

    assert.equal(succeeded, 1);
    assert.ok(errors.every((error) => error.status === 400));
    assert.equal(await seatsLeft(event.id), 0);
    assert.equal(await prisma.booking.count({ where: { eventId: event.id } }), 1);
  });

  it('returns the seats when a booking is cancelled', async () => {
    const event = await createEvent(5);
    const booking = await book(event.id, 2);

    const cancelled = await cancel(booking.id);

    assert.equal(cancelled.status, 'cancelled');
    assert.equal(await seatsLeft(event.id), 5);
  });

  it('returns the seats only once when a booking is cancelled several times at once', async () => {
    const event = await createEvent(5);
    const booking = await book(event.id, 2);

    const { succeeded, errors } = await runInParallel(() => cancel(booking.id));

    assert.equal(succeeded, 1);
    assert.ok(errors.every((error) => error.status === 400));
    assert.equal(await seatsLeft(event.id), 5);
  });
});
