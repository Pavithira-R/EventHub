import { prisma } from '../lib/prisma';
import { SafeUser } from '../types';

export interface CreateEventDTO {
  title: string;
  description: string;
  category: string;
  date: string;
  time: string;
  location: string;
  price?: number;
  image?: string;
  totalSeats: number;
  availableSeats?: number;
  featured?: boolean;
}

export const EventService = {
  async getAllEvents(search?: string, category?: string) {
    const where: any = {};

    if (category && category.toLowerCase() !== 'all') {
      where.category = {
        equals: category,
        mode: 'insensitive',
      };
    }

    if (search && search.trim()) {
      const q = search.trim();
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { location: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
      ];
    }

    const events = await prisma.event.findMany({
      where,
      include: {
        organizer: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return events.map((e) => ({
      ...e,
      organizerName: e.organizer?.name || 'EventHub Organizer',
    }));
  },

  async getEventById(id: string) {
    const event = await prisma.event.findUnique({
      where: { id },
      include: {
        organizer: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
    });

    if (!event) {
      throw { status: 404, message: `Event with ID '${id}' not found.` };
    }

    return {
      ...event,
      organizerName: event.organizer?.name || 'EventHub Organizer',
    };
  },

  async createEvent(dto: CreateEventDTO, organizer: SafeUser) {
    const total = Number(dto.totalSeats);
    const avail = typeof dto.availableSeats === 'number' ? Number(dto.availableSeats) : total;
    const priceVal = typeof dto.price === 'number' ? Number(dto.price) : 0;

    const newEvent = await prisma.event.create({
      data: {
        title: dto.title.trim(),
        description: dto.description.trim(),
        category: dto.category.trim(),
        date: dto.date.trim(),
        time: dto.time.trim(),
        location: dto.location.trim(),
        price: priceVal,
        image:
          dto.image ||
          'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=800&q=80',
        totalSeats: total,
        availableSeats: avail,
        featured: !!dto.featured,
        organizerId: organizer.id,
      },
      include: {
        organizer: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
    });

    return {
      ...newEvent,
      organizerName: organizer.name,
    };
  },

  async updateEvent(id: string, updates: Partial<CreateEventDTO>, organizer: SafeUser) {
    const event = await prisma.event.findUnique({ where: { id } });
    if (!event) {
      throw { status: 404, message: `Event with ID '${id}' not found.` };
    }

    // Role verification
    if (event.organizerId !== organizer.id && organizer.role !== 'organizer') {
      throw { status: 403, message: 'You are not authorized to update this event.' };
    }

    const updated = await prisma.event.update({
      where: { id },
      data: {
        ...(updates.title && { title: updates.title.trim() }),
        ...(updates.description && { description: updates.description.trim() }),
        ...(updates.category && { category: updates.category.trim() }),
        ...(updates.date && { date: updates.date.trim() }),
        ...(updates.time && { time: updates.time.trim() }),
        ...(updates.location && { location: updates.location.trim() }),
        ...(updates.price !== undefined && { price: Number(updates.price) }),
        ...(updates.image && { image: updates.image }),
        ...(updates.totalSeats !== undefined && { totalSeats: Number(updates.totalSeats) }),
        ...(updates.availableSeats !== undefined && { availableSeats: Number(updates.availableSeats) }),
        ...(updates.featured !== undefined && { featured: updates.featured }),
      },
      include: {
        organizer: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
    });

    return {
      ...updated,
      organizerName: updated.organizer?.name || organizer.name,
    };
  },

  async deleteEvent(id: string, organizer: SafeUser) {
    const event = await prisma.event.findUnique({ where: { id } });
    if (!event) {
      throw { status: 404, message: `Event with ID '${id}' not found.` };
    }

    if (event.organizerId !== organizer.id && organizer.role !== 'organizer') {
      throw { status: 403, message: 'You are not authorized to delete this event.' };
    }

    await prisma.event.delete({ where: { id } });
    return true;
  },
};
