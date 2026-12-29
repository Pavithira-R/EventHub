import { AuthService } from '../src/services/authService';
import { TokenStorage } from '../src/services/tokenStorage';

const mockStore = new Map<string, string>();

jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => mockStore.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => void mockStore.set(key, value),
  deleteItemAsync: async (key: string) => void mockStore.delete(key),
}));

const fetchMock = jest.fn();

const respond = (status: number, body: object) =>
  fetchMock.mockResolvedValueOnce({
    ok: status < 300,
    status,
    text: async () => JSON.stringify(body),
  });

const sentBody = () => JSON.parse(fetchMock.mock.calls[0][1].body);

const apiUser = {
  id: 'user-1',
  name: 'Test Student',
  email: 'student@example.com',
  role: 'student',
  phone: null,
  faculty: null,
  bio: null,
  avatarUrl: null,
};

describe('AuthService', () => {
  beforeEach(() => {
    mockStore.clear();
    fetchMock.mockReset();
    global.fetch = fetchMock;
  });

  it('signs in, saves the token and converts the user', async () => {
    respond(200, { success: true, data: { user: apiUser, token: 'new-token' } });

    const user = await AuthService.login({ email: ' student@example.com ', password: 'secret' });

    expect(user).toMatchObject({ id: 'user-1', role: 'attendee', phone: '' });
    expect(sentBody()).toEqual({ email: 'student@example.com', password: 'secret' });
    await expect(TokenStorage.get()).resolves.toBe('new-token');
  });

  it('shows the login error even when an old token was still saved', async () => {
    await TokenStorage.set('old-token');
    respond(401, { success: false, message: 'Invalid email or password.' });

    await expect(AuthService.login({ email: 'a@b.lk', password: 'wrong' })).rejects.toThrow(
      'Invalid email or password.'
    );
    await expect(TokenStorage.get()).resolves.toBeNull();
  });

  it('registers attendees with the role name used by the backend', async () => {
    respond(201, { success: true, data: { user: apiUser, token: 'new-token' } });

    await AuthService.register({
      name: 'Test Student',
      email: 'student@example.com',
      password: 'secret1',
      role: 'attendee',
    });

    expect(sentBody().role).toBe('student');
  });

  it('restores the user of a saved session', async () => {
    await TokenStorage.set('saved-token');
    respond(200, { success: true, data: { ...apiUser, role: 'organizer' } });

    await expect(AuthService.getCurrentUser()).resolves.toMatchObject({ role: 'organizer' });
  });

  it('has no current user without a saved session', async () => {
    await expect(AuthService.getCurrentUser()).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('has no current user when the saved session has expired', async () => {
    await TokenStorage.set('old-token');
    respond(401, { success: false, message: 'Authentication required.' });

    await expect(AuthService.getCurrentUser()).resolves.toBeNull();
  });

  it('keeps the saved session when the server cannot be reached', async () => {
    await TokenStorage.set('saved-token');
    fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'));

    await expect(AuthService.getCurrentUser()).rejects.toMatchObject({ status: 0 });
    await expect(TokenStorage.get()).resolves.toBe('saved-token');
  });

  it('forgets the session on logout', async () => {
    await TokenStorage.set('saved-token');

    await AuthService.logout();

    await expect(TokenStorage.get()).resolves.toBeNull();
  });
});
