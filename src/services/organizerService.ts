import { BookingItem, EventItem, OrganizerStats } from '../types';
import { isUpcomingDate, parseEventDate } from '../utils/dates';
import { BookingService } from './bookingService';
import { EventService } from './eventService';

export interface OrganizerOverview {
  stats: OrganizerStats;
  upcomingEvents: EventItem[];
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

/** Calculates the dashboard figures. Cancelled bookings are not counted. */
export function calculateStats(events: EventItem[], bookings: BookingItem[]): OrganizerStats {
  const confirmed = bookings.filter((booking) => booking.status === 'confirmed');
  const totalSeats = sum(events.map((event) => event.totalSeats));
  const freeSeats = sum(events.map((event) => event.availableSeats));

  return {
    totalEvents: events.length,
    activeEvents: events.filter((event) => isUpcomingDate(event.date)).length,
    totalBookings: confirmed.length,
    totalRevenue: sum(confirmed.map((booking) => booking.totalAmount)),
    seatsFilledPercent:
      totalSeats > 0 ? Math.round(((totalSeats - freeSeats) / totalSeats) * 100) : 0,
  };
}

/** Returns the events still to come, soonest first and unreadable dates last. */
export function getUpcomingEvents(events: EventItem[]): EventItem[] {
  const time = (event: EventItem) =>
    parseEventDate(event.date)?.getTime() ?? Number.MAX_SAFE_INTEGER;

  return events.filter((event) => isUpcomingDate(event.date)).sort((a, b) => time(a) - time(b));
}

export const OrganizerService = {
  /** Returns the figures and upcoming events of one organizer. */
  async getOverview(organizerId: string): Promise<OrganizerOverview> {
    const events = await EventService.getOrganizerEvents(organizerId);
    const bookings = await BookingService.getEventBookings(events.map((event) => event.id));

    return {
      stats: calculateStats(events, bookings),
      upcomingEvents: getUpcomingEvents(events),
    };
  },
};
