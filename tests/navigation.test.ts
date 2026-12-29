import { getRedirect } from '../src/utils/navigation';

const visitor = { isAuthenticated: false, isOrganizer: false };
const student = { isAuthenticated: true, isOrganizer: false };
const organizer = { isAuthenticated: true, isOrganizer: true };

describe('getRedirect for visitors', () => {
  it.each([
    [[]],
    [['(auth)', 'welcome']],
    [['(tabs)']],
    [['(tabs)', 'my-bookings']],
    [['(tabs)', 'profile']],
    [['event', '[id]']],
  ])('lets them open %j', (segments: string[]) => {
    expect(getRedirect(segments, visitor)).toBeNull();
  });

  it.each([
    [['event', 'book']],
    [['event', 'confirmation']],
    [['profile', 'edit']],
    [['(tabs)', 'organizer']],
    [['organizer']],
    [['organizer', 'add-event']],
  ])('asks them to sign in for %j', (segments: string[]) => {
    expect(getRedirect(segments, visitor)).toBe('/(auth)/login');
  });
});

describe('getRedirect after signing in', () => {
  it('opens the home screen', () => {
    expect(getRedirect(['(auth)', 'login'], student)).toBe('/(tabs)');
  });

  it('continues with the booking that needed an account', () => {
    expect(getRedirect(['(auth)', 'register'], student, '/event/book?id=1')).toBe(
      '/event/book?id=1'
    );
  });

  it.each(['https://example.com', '//example.com', '/\\example.com', ['/a']])(
    'ignores the address %j outside the app',
    (returnTo) => {
      expect(getRedirect(['(auth)', 'login'], student, returnTo)).toBe('/(tabs)');
    }
  );
});

describe('getRedirect for organizer screens', () => {
  it('keeps students out', () => {
    expect(getRedirect(['organizer', 'events'], student)).toBe('/(tabs)');
    expect(getRedirect(['(tabs)', 'organizer'], student)).toBe('/(tabs)');
  });

  it('lets organizers in', () => {
    expect(getRedirect(['organizer', 'events'], organizer)).toBeNull();
  });
});
