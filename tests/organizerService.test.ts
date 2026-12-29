import { calculateStats, getUpcomingEvents } from '../src/services/organizerService';
import { BookingItem, EventItem } from '../src/types';

jest.mock('expo-secure-store', () => ({}));

const event = (changes: Partial<EventItem>) =>
  ({ date: 'Dec 01, 2099', totalSeats: 100, availableSeats: 100, ...changes }) as EventItem;

const booking = (changes: Partial<BookingItem>) =>
  ({ status: 'confirmed', totalAmount: 0, ...changes }) as BookingItem;

describe('getUpcomingEvents', () => {
  it('lists the soonest event first and leaves out past events', () => {
    const events = [
      event({ id: 'unknown', date: 'To be announced' }),
      event({ id: 'later', date: 'Dec 01, 2099' }),
      event({ id: 'past', date: 'Dec 01, 2020' }),
      event({ id: 'sooner', date: 'Oct 25, 2099' }),
    ];

    expect(getUpcomingEvents(events).map((e) => e.id)).toEqual(['sooner', 'later', 'unknown']);
  });
});

describe('calculateStats', () => {
  it('counts all events, and past events as not active', () => {
    const stats = calculateStats([event({}), event({ date: 'Dec 01, 2020' })], []);

    expect(stats).toMatchObject({ totalEvents: 2, activeEvents: 1 });
  });

  it('leaves cancelled bookings out of bookings and revenue', () => {
    const stats = calculateStats(
      [event({})],
      [
        booking({ totalAmount: 500 }),
        booking({ totalAmount: 250 }),
        booking({ totalAmount: 900, status: 'cancelled' }),
      ]
    );

    expect(stats).toMatchObject({ totalBookings: 2, totalRevenue: 750 });
  });

  it('calculates the filled seats over all events together', () => {
    const stats = calculateStats(
      [
        event({ totalSeats: 300, availableSeats: 300 }),
        event({ totalSeats: 100, availableSeats: 0 }),
      ],
      []
    );

    expect(stats.seatsFilledPercent).toBe(25);
  });

  it('shows zeros for an organizer without events', () => {
    expect(calculateStats([], [])).toEqual({
      totalEvents: 0,
      activeEvents: 0,
      totalBookings: 0,
      totalRevenue: 0,
      seatsFilledPercent: 0,
    });
  });
});
