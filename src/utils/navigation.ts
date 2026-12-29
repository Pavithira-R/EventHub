const HOME = '/(tabs)';
const LOGIN = '/(auth)/login';

interface Session {
  isAuthenticated: boolean;
  isOrganizer: boolean;
}

/** Screens that visitors may open without signing in. */
function isPublicScreen([group, screen]: string[]): boolean {
  switch (group) {
    case undefined:
    case '(auth)':
      return true;
    case '(tabs)':
      // My Bookings and Profile show visitors a prompt to sign in
      return screen !== 'organizer';
    case 'event':
      return screen === '[id]';
    default:
      return false;
  }
}

/** Accepts only paths inside the app. */
function isAppPath(path: unknown): path is string {
  return typeof path === 'string' && /^\/(?![/\\])/.test(path);
}

/**
 * Decides whether the user has to be sent to another screen.
 *
 * @param segments Current route, as returned by useSegments
 * @param returnTo Screen to open after signing in
 * @returns The path to open, or null when the user may stay
 */
export function getRedirect(
  segments: string[],
  { isAuthenticated, isOrganizer }: Session,
  returnTo?: unknown
): string | null {
  if (!isAuthenticated) {
    return isPublicScreen(segments) ? null : LOGIN;
  }

  const [group, screen] = segments;

  if (group === '(auth)' && (screen === 'login' || screen === 'register')) {
    return isAppPath(returnTo) ? returnTo : HOME;
  }

  const isOrganizerScreen = group === 'organizer' || (group === '(tabs)' && screen === 'organizer');
  return isOrganizerScreen && !isOrganizer ? HOME : null;
}
