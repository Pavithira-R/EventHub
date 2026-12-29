import { apiClient, setSessionExpiredHandler } from '../src/services/apiClient';
import { TokenStorage } from '../src/services/tokenStorage';

const mockStore = new Map<string, string>();

jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => mockStore.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => void mockStore.set(key, value),
  deleteItemAsync: async (key: string) => void mockStore.delete(key),
}));

const fetchMock = jest.fn();

const respond = (status: number, body: unknown) =>
  fetchMock.mockResolvedValueOnce({
    ok: status >= 200 && status < 300,
    status,
    text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
  });

const lastRequest = () => {
  const [url, options] = fetchMock.mock.calls[0];
  return { url: url as string, options: options as RequestInit };
};

describe('apiClient', () => {
  beforeEach(() => {
    mockStore.clear();
    fetchMock.mockReset();
    global.fetch = fetchMock;
  });

  afterEach(() => setSessionExpiredHandler(undefined));

  it('returns the data part of a successful response', async () => {
    respond(200, { success: true, data: [{ id: '1' }] });

    await expect(apiClient.get('/events')).resolves.toEqual([{ id: '1' }]);
  });

  it('encodes search values and leaves out empty ones', async () => {
    respond(200, { success: true, data: [] });

    await apiClient.get('/events', { search: 'art & music', category: undefined });

    expect(lastRequest().url).toMatch(/\/api\/events\?search=art%20%26%20music$/);
  });

  it('sends the saved token and a JSON body', async () => {
    await TokenStorage.set('my-token');
    respond(201, { success: true, data: {} });

    await apiClient.post('/bookings', { eventId: '1' });

    expect(lastRequest().options).toMatchObject({
      method: 'POST',
      body: '{"eventId":"1"}',
      headers: { Authorization: 'Bearer my-token', 'Content-Type': 'application/json' },
    });
  });

  it('shows the validation messages sent by the backend', async () => {
    respond(400, { success: false, message: 'Validation failed.', errors: ['A.', 'B.'] });

    await expect(apiClient.post('/events', {})).rejects.toMatchObject({
      message: 'A.\nB.',
      status: 400,
    });
  });

  it('ends the session when a saved token is refused', async () => {
    const onExpired = jest.fn();
    setSessionExpiredHandler(onExpired);
    await TokenStorage.set('old-token');
    respond(401, { success: false, message: 'Authentication required.' });

    await expect(apiClient.get('/bookings')).rejects.toMatchObject({ status: 401 });

    expect(onExpired).toHaveBeenCalledTimes(1);
    await expect(TokenStorage.get()).resolves.toBeNull();
  });

  it('keeps the message of a failed login', async () => {
    const onExpired = jest.fn();
    setSessionExpiredHandler(onExpired);
    respond(401, { success: false, message: 'Invalid email or password.' });

    await expect(apiClient.post('/auth/login', {})).rejects.toThrow('Invalid email or password.');
    expect(onExpired).not.toHaveBeenCalled();
  });

  it('explains when the server cannot be reached', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'));

    await expect(apiClient.get('/events')).rejects.toMatchObject({
      message: expect.stringContaining('Could not reach the EventHub server'),
      status: 0,
    });
  });

  it('copes with a response that is not JSON', async () => {
    respond(502, '<html>Bad gateway</html>');

    await expect(apiClient.get('/events')).rejects.toMatchObject({
      message: 'Something went wrong. Please try again.',
      status: 502,
    });
  });
});
