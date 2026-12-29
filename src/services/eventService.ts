import { ALL_CATEGORIES } from '../constants/Categories';
import { EventItem } from '../types';
import { ApiError, apiClient } from './apiClient';

/** Details an organizer fills in. The backend adds the organizer and free seats. */
export type EventInput = Pick<
  EventItem,
  'title' | 'description' | 'category' | 'date' | 'time' | 'location' | 'price' | 'totalSeats'
> &
  Partial<Pick<EventItem, 'image'>>;

export const EventService = {
  /** Returns all events, optionally filtered by search text and category. */
  getEvents(search = '', category: string = ALL_CATEGORIES): Promise<EventItem[]> {
    return apiClient.get<EventItem[]>('/events', {
      search: search.trim(),
      category: category === ALL_CATEGORIES ? undefined : category,
    });
  },

  /** Returns one event, or undefined when it does not exist. */
  async getEventById(id: string): Promise<EventItem | undefined> {
    try {
      return await apiClient.get<EventItem>(`/events/${encodeURIComponent(id)}`);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return undefined;
      throw error;
    }
  },

  /** Returns the events created by one organizer. */
  async getOrganizerEvents(organizerId: string): Promise<EventItem[]> {
    const events = await this.getEvents();
    return events.filter((event) => event.organizerId === organizerId);
  },

  createEvent(event: EventInput): Promise<EventItem> {
    return apiClient.post<EventItem>('/events', event);
  },

  updateEvent(id: string, changes: Partial<EventInput>): Promise<EventItem> {
    return apiClient.put<EventItem>(`/events/${encodeURIComponent(id)}`, changes);
  },

  async deleteEvent(id: string): Promise<void> {
    await apiClient.delete(`/events/${encodeURIComponent(id)}`);
  },
};
