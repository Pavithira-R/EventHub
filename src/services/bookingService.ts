import { BookingItem, OrganizerStats, User } from '../types';
import { isUpcomingDate } from '../utils/dates';
import { apiClient } from './apiClient';

/** Booking as sent by the backend. */
type ApiBooking = Omit<BookingItem, 'isUpcoming' | 'customerPhone'> & {
  customerPhone: string | null;
};

export type BookingInput = Pick<
  BookingItem,
  'eventId' | 'ticketsCount' | 'customerName' | 'customerEmail' | 'customerPhone'
>;

const toBooking = (booking: ApiBooking): BookingItem => ({
  ...booking,
  customerPhone: booking.customerPhone ?? undefined,
  isUpcoming: booking.status === 'confirmed' && isUpcomingDate(booking.eventDate),
});

/** The backend sends own tickets, and for organizers also bookings for their events. */
async function getAllBookings(): Promise<BookingItem[]> {
  return (await apiClient.get<ApiBooking[]>('/bookings')).map(toBooking);
}

export const BookingService = {
  /** Returns the tickets of the signed-in user. */
  async getMyBookings(user: User): Promise<BookingItem[]> {
    const email = user.email.toLowerCase();
    return (await getAllBookings()).filter(
      (booking) => booking.userId === user.id || booking.customerEmail.toLowerCase() === email
    );
  },

  /** Returns everyone's bookings for the given events of an organizer. */
  async getEventBookings(eventIds: string[]): Promise<BookingItem[]> {
    return (await getAllBookings()).filter((booking) => eventIds.includes(booking.eventId));
  },

  /** Reserves seats. The backend calculates the price and checks the free seats. */
  async createBooking(booking: BookingInput): Promise<BookingItem> {
    return toBooking(await apiClient.post<ApiBooking>('/bookings', booking));
  },

  /** Cancels a booking and gives its seats back. */
  async cancelBooking(id: string): Promise<void> {
    await apiClient.delete(`/bookings/${encodeURIComponent(id)}`);
  },

  /** Sample figures for the organizer dashboard. */
  async getOrganizerStats(): Promise<OrganizerStats> {
    return { totalEvents: 6, totalBookings: 184, activeEvents: 4, totalRevenue: 24500 };
  },
};
