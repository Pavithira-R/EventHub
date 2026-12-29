/**
 * Integration tests for changing the number of seats of an event.
 *
 * They run against the database in DATABASE_URL. Each run creates its own
 * organizer and events, and removes them again afterwards.
 */
import './setup';
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { prisma } from '../src/lib/prisma';
import { EventService } from '../src/services/eventService';
import type { SafeUser } from '../src/types';

const email = `test-${Date.now()}-capacity@example.com`;

let organizer: SafeUser;

/** Creates an event with 10 seats, of which 4 are booked. */
const createEvent = () =>
  prisma.event.create({
    data: {
      title: 'Capacity test',
      image: '',
      description: 'Created by an automated test',
      date: 'Dec 01, 2027',
      time: '10:00 AM',
      location: 'Test Hall',
      category: 'Technology',
      totalSeats: 10,
      availableSeats: 6,
      organizerId: organizer.id,
    },
  });

describe('Event capacity', () => {
  before(async () => {
    organizer = (await prisma.user.create({
      data: { name: 'Test Organizer', email, password: 'not-a-real-hash', role: 'organizer' },
    })) as unknown as SafeUser;
  });

  after(async () => {
    await prisma.user.deleteMany({ where: { email } });
    await prisma.$disconnect();
  });

  it('adds new seats to the free seats', async () => {
    const event = await createEvent();

    const updated = await EventService.updateEvent(event.id, { totalSeats: 15 }, organizer);

    assert.equal(updated.totalSeats, 15);
    assert.equal(updated.availableSeats, 11);
  });

  it('can be lowered to the number of booked seats', async () => {
    const event = await createEvent();

    const updated = await EventService.updateEvent(event.id, { totalSeats: 4 }, organizer);

    assert.equal(updated.availableSeats, 0);
  });

  it('cannot be lower than the number of booked seats', async () => {
    const event = await createEvent();

    await assert.rejects(
      EventService.updateEvent(event.id, { title: 'Changed', totalSeats: 3 }, organizer),
      { status: 400, message: 'Total seats cannot be lower than the 4 seats already booked.' }
    );

    const unchanged = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    assert.equal(unchanged.title, 'Capacity test');
    assert.equal(unchanged.totalSeats, 10);
  });

  it('must be a positive whole number', async () => {
    const event = await createEvent();

    for (const totalSeats of [0, -5, 2.5]) {
      await assert.rejects(EventService.updateEvent(event.id, { totalSeats }, organizer), {
        status: 400,
      });
    }
  });

  it('stays the same when other details are changed', async () => {
    const event = await createEvent();

    const updated = await EventService.updateEvent(event.id, { price: 100 }, organizer);

    assert.equal(updated.totalSeats, 10);
    assert.equal(updated.availableSeats, 6);
  });
});
