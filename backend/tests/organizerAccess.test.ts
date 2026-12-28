/**
 * Integration tests for what an organizer may see and change.
 *
 * They run against the database in DATABASE_URL. Each run creates its own
 * users, events and bookings, and removes them again afterwards.
 */
import './setup';
import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import type { Event } from '@prisma/client';
import { prisma } from '../src/lib/prisma';
import { BookingService } from '../src/services/bookingService';
import { EventService } from '../src/services/eventService';
import type { SafeUser } from '../src/types';

const runId = `test-${Date.now()}-access`;
const forbidden = { status: 403 };

let owner: SafeUser;
let otherOrganizer: SafeUser;
let student: SafeUser;
let event: Event;
let bookingId: string;

const createUser = async (label: string, role: string) =>
  (await prisma.user.create({
    data: {
      name: `Test ${label}`,
      email: `${runId}-${label}@example.com`,
      password: 'not-a-real-hash',
      role,
    },
  })) as unknown as SafeUser;

const bookingIdsFor = async (user: SafeUser) =>
  (await BookingService.getAllBookings(user)).map((booking) => booking.id);

describe('Organizer access', () => {
  before(async () => {
    owner = await createUser('owner', 'organizer');
    otherOrganizer = await createUser('other', 'organizer');
    student = await createUser('student', 'student');
  });

  beforeEach(async () => {
    event = await prisma.event.create({
      data: {
        title: runId,
        image: '',
        description: 'Created by an automated test',
        date: 'Dec 01, 2027',
        time: '10:00 AM',
        location: 'Test Hall',
        category: 'Technology',
        totalSeats: 10,
        availableSeats: 10,
        organizerId: owner.id,
      },
    });
    const booking = await BookingService.createBooking(
      { eventId: event.id, ticketsCount: 1 },
      student
    );
    bookingId = booking.id;
  });

  after(async () => {
    // Events and bookings are removed with their users by cascading deletes.
    await prisma.user.deleteMany({ where: { email: { startsWith: runId } } });
    await prisma.$disconnect();
  });

  it('lets an organizer edit and delete their own event', async () => {
    const updated = await EventService.updateEvent(event.id, { price: 100 }, owner);
    assert.equal(updated.price, 100);

    await EventService.deleteEvent(event.id, owner);
    assert.equal(await prisma.event.count({ where: { id: event.id } }), 0);
  });

  it("refuses to edit or delete another organizer's event", async () => {
    await assert.rejects(
      EventService.updateEvent(event.id, { title: 'Changed' }, otherOrganizer),
      forbidden
    );
    await assert.rejects(EventService.deleteEvent(event.id, otherOrganizer), forbidden);

    const unchanged = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    assert.equal(unchanged.title, runId);
  });

  it('lets an organizer see and cancel bookings for their own event', async () => {
    assert.ok((await bookingIdsFor(owner)).includes(bookingId));
    assert.equal((await BookingService.getBookingById(bookingId, owner)).id, bookingId);
    assert.equal((await BookingService.cancelBooking(bookingId, owner)).status, 'cancelled');
  });

  it("hides bookings for another organizer's event", async () => {
    assert.deepEqual(await bookingIdsFor(otherOrganizer), []);
    await assert.rejects(BookingService.getBookingById(bookingId, otherOrganizer), forbidden);
    await assert.rejects(BookingService.cancelBooking(bookingId, otherOrganizer), forbidden);
  });

  it("shows organizers the tickets they booked for someone else's event", async () => {
    const own = await BookingService.createBooking(
      { eventId: event.id, ticketsCount: 1 },
      otherOrganizer
    );

    assert.deepEqual(await bookingIdsFor(otherOrganizer), [own.id]);
    assert.equal((await BookingService.cancelBooking(own.id, otherOrganizer)).status, 'cancelled');
  });

  it('still lets students see and cancel their own bookings', async () => {
    assert.ok((await bookingIdsFor(student)).includes(bookingId));
    assert.equal((await BookingService.cancelBooking(bookingId, student)).status, 'cancelled');
  });
});
