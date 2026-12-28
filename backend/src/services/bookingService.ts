import { prisma } from '../lib/prisma';
import { SafeUser } from '../types';

export interface CreateBookingDTO {
  eventId: string;
  ticketsCount: number;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
}

export const BookingService = {
  async getAllBookings(user?: SafeUser) {
    const where: any = {};

    if (user && user.role !== 'organizer') {
      where.OR = [{ userId: user.id }, { customerEmail: user.email.toLowerCase() }];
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

    if (
      user &&
      user.role !== 'organizer' &&
      booking.userId !== user.id &&
      booking.customerEmail.toLowerCase() !== user.email.toLowerCase()
    ) {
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

    // Execute atomic transaction to prevent race conditions during seat deduction
    return prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({
        where: { id: dto.eventId },
      });

      if (!event) {
        throw { status: 404, message: `Event '${dto.eventId}' not found.` };
      }

      if (event.availableSeats < ticketsCount) {
        throw {
          status: 400,
          message: `Not enough available seats. Only ${event.availableSeats} seat(s) remaining.`,
        };
      }

      // 1. Deduct seats atomically
      await tx.event.update({
        where: { id: event.id },
        data: {
          availableSeats: {
            decrement: ticketsCount,
          },
        },
      });

      // 2. Generate Unique Booking Reference
      const randomRef = `EH-BK-${Math.floor(1000 + Math.random() * 9000)}`;
      const totalAmount = event.price * ticketsCount;

      const bookingDate = new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });

      // 3. Create Booking Record
      const newBooking = await tx.booking.create({
        data: {
          bookingRef: randomRef,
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

      if (
        user &&
        user.role !== 'organizer' &&
        booking.userId !== user.id &&
        booking.customerEmail.toLowerCase() !== user.email.toLowerCase()
      ) {
        throw { status: 403, message: 'You are not authorized to cancel this booking.' };
      }

      if (booking.status === 'cancelled') {
        throw { status: 400, message: 'This booking is already cancelled.' };
      }

      // 1. Update booking status
      const updatedBooking = await tx.booking.update({
        where: { id: booking.id },
        data: { status: 'cancelled' },
        include: { event: true },
      });

      // 2. Restore available seats to event
      await tx.event.update({
        where: { id: booking.eventId },
        data: {
          availableSeats: {
            increment: booking.ticketsCount,
          },
        },
      });

      return {
        ...updatedBooking,
        eventTitle: booking.event?.title || 'Campus Event',
        eventDate: booking.event?.date || booking.bookingDate,
      };
    });
  },
};
