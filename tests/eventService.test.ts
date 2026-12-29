import { ApiError, apiClient } from '../src/services/apiClient';
import { EventService } from '../src/services/eventService';

jest.mock('expo-secure-store', () => ({}));

describe('EventService', () => {
  const get = jest.spyOn(apiClient, 'get');

  beforeEach(() => get.mockReset());

  it('asks the backend to search and filter', async () => {
    get.mockResolvedValueOnce([]);

    await EventService.getEvents(' acoustic ', 'Music');

    expect(get).toHaveBeenCalledWith('/events', { search: 'acoustic', category: 'Music' });
  });

  it('does not filter when all categories are selected', async () => {
    get.mockResolvedValueOnce([]);

    await EventService.getEvents('', 'All');

    expect(get).toHaveBeenCalledWith('/events', { search: '', category: undefined });
  });

  it('returns undefined for an event that does not exist', async () => {
    get.mockRejectedValueOnce(new ApiError('Not found.', 404));

    await expect(EventService.getEventById('missing')).resolves.toBeUndefined();
  });

  it('passes on other errors, so they are not shown as a missing event', async () => {
    get.mockRejectedValueOnce(new ApiError('Could not reach the server.', 0));

    await expect(EventService.getEventById('1')).rejects.toThrow('Could not reach the server.');
  });

  it('returns only the events of the given organizer', async () => {
    get.mockResolvedValueOnce([
      { id: '1', organizerId: 'me' },
      { id: '2', organizerId: 'someone-else' },
    ]);

    await expect(EventService.getOrganizerEvents('me')).resolves.toEqual([
      { id: '1', organizerId: 'me' },
    ]);
  });
});
