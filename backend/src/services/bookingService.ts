import { createBookingReference } from '../lib/bookingReference';
import { prisma } from '../lib/prisma';
import { SafeUser } from '../types';

export interface CreateBookingDTO {
  eventId: string;
  ticketsCount: number;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
}

/** A booking is open to the person who made it and to the event's organizer. */
const canAccessBooking = (
  user: SafeUser,
  booking: { userId: string; customerEmail: string; event: { organizerId: string } }
): boolean =>
  booking.userId === user.id ||
  booking.customerEmail.toLowerCase() === user.email.toLowerCase() ||
  booking.event.organizerId === user.id;

export const BookingService = {
  async getAllBookings(user?: SafeUser) {
    const where: any = {};

    if (user) {
      where.OR = [
        { userId: user.id },
        { customerEmail: user.email.toLowerCase() },
        { event: { organizerId: user.id } },
      ];
    }

    const bookings = await prisma.booking.findMany({
      where,
      include: {
        event: {
          select: {
            id: true,
            title: true,
            category: true,
            location: true,
            date: true,
            time: true,
            price: true,
            image: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return bookings.map((b) => ({
      ...b,
      eventTitle: b.event?.title || 'Campus Event',
      eventCategory: b.event?.category,
      eventLocation: b.event?.location,
      eventDate: b.event?.date || b.bookingDate,
      eventTime: b.event?.time,
      eventImage: b.event?.image,
    }));
  },

  async getBookingById(id: string, user?: SafeUser) {
    const booking = await prisma.booking.findFirst({
      where: {
        OR: [{ id }, { bookingRef: id }],
      },
      include: {
        event: true,
      },
    });

    if (!booking) {
      throw { status: 404, message: `Booking '${id}' not found.` };
    }

    if (user && !canAccessBooking(user, booking)) {
      throw { status: 403, message: 'You are not authorized to view this booking.' };
    }

    return {
      ...booking,
      eventTitle: booking.event?.title || 'Campus Event',
      eventCategory: booking.event?.category,
      eventLocation: booking.event?.location,
      eventDate: booking.event?.date || booking.bookingDate,
      eventTime: booking.event?.time,
      eventImage: booking.event?.image,
    };
  },

  async createBooking(dto: CreateBookingDTO, user: SafeUser) {
    const ticketsCount = Number(dto.ticketsCount);

    if (ticketsCount <= 0) {
      throw { status: 400, message: 'Ticket count must be greater than 0.' };
    }

    if (ticketsCount > 5) {
      throw { status: 400, message: 'Maximum 5 tickets allowed per reservation.' };
    }

    // Seats and booking are saved together, or not at all
    return prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({
        where: { id: dto.eventId },
      });

      if (!event) {
        throw { status: 404, message: `Event '${dto.eventId}' not found.` };
      }

      // 1. Check and deduct seats in one statement, so simultaneous bookings
      // cannot both take the same seat
      const seatUpdate = await tx.event.updateMany({
        where: { id: event.id, availableSeats: { gte: ticketsCount } },
        data: {
          availableSeats: {
            decrement: ticketsCount,
          },
        },
      });

      if (seatUpdate.count === 0) {
        const { availableSeats } = await tx.event.findUniqueOrThrow({
          where: { id: event.id },
          select: { availableSeats: true },
        });
        throw {
          status: 400,
          message: `Not enough available seats. Only ${availableSeats} seat(s) remaining.`,
        };
      }

      // 2. Generate Unique Booking Reference
      const bookingRef = await createBookingReference(
        async (reference) => (await tx.booking.count({ where: { bookingRef: reference } })) > 0
      );
      const totalAmount = event.price * ticketsCount;

      const bookingDate = new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });

      // 3. Create Booking Record
      const newBooking = await tx.booking.create({
        data: {
          bookingRef,
          eventId: event.id,
          userId: user.id,
          ticketsCount,
          totalAmount,
          status: 'confirmed',
          bookingDate,
          customerName: dto.customerName?.trim() || user.name,
          customerEmail: dto.customerEmail?.trim().toLowerCase() || user.email.toLowerCase(),
          customerPhone: dto.customerPhone?.trim() || user.phone,
        },
        include: {
          event: true,
        },
      });

      return {
        ...newBooking,
        eventTitle: event.title,
        eventCategory: event.category,
        eventLocation: event.location,
        eventDate: event.date,
        eventTime: event.time,
        eventImage: event.image,
      };
    });
  },

  async cancelBooking(id: string, user?: SafeUser) {
    return prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findFirst({
        where: {
          OR: [{ id }, { bookingRef: id }],
        },
        include: {
          event: true,
        },
      });

      if (!booking) {
        throw { status: 404, message: `Booking '${id}' not found.` };
      }

      if (user && !canAccessBooking(user, booking)) {
        throw { status: 403, message: 'You are not authorized to cancel this booking.' };
      }

      // 1. Cancel only if not cancelled yet, so simultaneous requests cannot
      // return the same seats twice
      const statusUpdate = await tx.booking.updateMany({
        where: { id: booking.id, status: { not: 'cancelled' } },
        data: { status: 'cancelled' },
      });

      if (statusUpdate.count === 0) {
        throw { status: 400, message: 'This booking is already cancelled.' };
      }

      // 2. Restore available seats to event
      await tx.event.update({
        where: { id: booking.eventId },
        data: {
          availableSeats: {
            increment: booking.ticketsCount,
          },
        },
      });

      const updatedBooking = await tx.booking.findUniqueOrThrow({
        where: { id: booking.id },
        include: { event: true },
      });

      return {
        ...updatedBooking,
        eventTitle: booking.event?.title || 'Campus Event',
        eventDate: booking.event?.date || booking.bookingDate,
      };
    });
  },
};
