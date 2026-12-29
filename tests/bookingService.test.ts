import { apiClient } from '../src/services/apiClient';
import { BookingService } from '../src/services/bookingService';
import { User } from '../src/types';

jest.mock('expo-secure-store', () => ({}));

const user: User = {
  id: 'me',
  name: 'Test User',
  email: 'me@example.com',
  phone: '',
  role: 'organizer',
};

const booking = (changes: object) => ({
  id: 'b1',
  bookingRef: 'EH-BK-1000',
  userId: 'me',
  eventId: 'e1',
  customerEmail: 'me@example.com',
  customerPhone: null,
  eventDate: 'Dec 01, 2099',
  status: 'confirmed',
  ...changes,
});

describe('BookingService', () => {
  const get = jest.spyOn(apiClient, 'get');
  const post = jest.spyOn(apiClient, 'post');

  beforeEach(() => {
    get.mockReset();
    post.mockReset();
  });

  it("leaves other people's bookings out of an organizer's own tickets", async () => {
    get.mockResolvedValueOnce([
      booking({ id: 'mine' }),
      booking({ id: 'booked-for-me', userId: 'friend', customerEmail: 'Me@Example.com' }),
      booking({ id: 'attendee', userId: 'other', customerEmail: 'other@example.com' }),
    ]);

    const bookings = await BookingService.getMyBookings(user);

    expect(bookings.map((b) => b.id)).toEqual(['mine', 'booked-for-me']);
  });

  it('marks only confirmed bookings for coming events as upcoming', async () => {
    get.mockResolvedValueOnce([
      booking({ id: 'coming' }),
      booking({ id: 'past', eventDate: 'Dec 01, 2020' }),
      booking({ id: 'cancelled', status: 'cancelled' }),
    ]);

    const bookings = await BookingService.getMyBookings(user);

    expect(bookings.filter((b) => b.isUpcoming).map((b) => b.id)).toEqual(['coming']);
  });

  it('returns the bookings of one event', async () => {
    get.mockResolvedValueOnce([booking({ id: '1' }), booking({ id: '2', eventId: 'e2' })]);

    const bookings = await BookingService.getEventBookings(['e2']);

    expect(bookings.map((b) => b.id)).toEqual(['2']);
  });

  it('returns the saved booking after booking', async () => {
    const request = {
      eventId: 'e1',
      ticketsCount: 2,
      customerName: 'Test User',
      customerEmail: 'me@example.com',
      customerPhone: '',
    };
    post.mockResolvedValueOnce(booking({ bookingRef: 'EH-BK-2000', totalAmount: 500 }));

    const saved = await BookingService.createBooking(request);

    expect(post).toHaveBeenCalledWith('/bookings', request);
    expect(saved).toMatchObject({ bookingRef: 'EH-BK-2000', totalAmount: 500, isUpcoming: true });
  });
});
