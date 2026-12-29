import { LoginCredentials, RegisterData, User } from '../types';
import { ApiError, apiClient } from './apiClient';
import { TokenStorage } from './tokenStorage';

/** User as sent by the backend. */
interface ApiUser {
  id: string;
  name: string;
  email: string;
  role: 'student' | 'attendee' | 'organizer';
  phone: string | null;
  faculty: string | null;
  bio: string | null;
  avatarUrl: string | null;
}

interface AuthResult {
  user: ApiUser;
  token: string;
}

/** The backend calls attendees "student", and sends null for empty fields. */
const toUser = (user: ApiUser): User => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role === 'organizer' ? 'organizer' : 'attendee',
  phone: user.phone ?? '',
  faculty: user.faculty ?? undefined,
  bio: user.bio ?? undefined,
  avatarUrl: user.avatarUrl ?? undefined,
});

async function startSession(path: string, body: object): Promise<User> {
  await TokenStorage.clear();
  const { user, token } = await apiClient.post<AuthResult>(path, body);
  await TokenStorage.set(token);
  return toUser(user);
}

export const AuthService = {
  /** Signs in and saves the session on the device. */
  login({ email, password }: LoginCredentials): Promise<User> {
    return startSession('/auth/login', { email: email.trim(), password });
  },

  /** Creates an account and signs in with it. */
  register(data: RegisterData): Promise<User> {
    return startSession('/auth/register', {
      ...data,
      role: data.role === 'organizer' ? 'organizer' : 'student',
    });
  },

  /** Removes the saved session from the device. */
  logout(): Promise<void> {
    return TokenStorage.clear();
  },

  /** Returns the user of the saved session, or null when nobody is signed in. */
  async getCurrentUser(): Promise<User | null> {
    if (!(await TokenStorage.get())) return null;

    try {
      return toUser(await apiClient.get<ApiUser>('/auth/profile'));
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return null;
      throw error;
    }
  },

  /** Saves profile changes of the signed-in user. */
  async updateProfile(updates: Partial<User>): Promise<User> {
    const { name, email, phone, faculty, bio } = updates;
    return toUser(await apiClient.put<ApiUser>('/auth/profile', { name, email, phone, faculty, bio }));
  },
};
