import { API_URL } from '../config/api';
import { TokenStorage } from './tokenStorage';

const REQUEST_TIMEOUT_MS = 15000;

/** Shape of every response sent by the backend. */
interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  errors?: string[];
}

/** A failed request. The message can be shown to the user. */
export class ApiError extends Error {
  constructor(
    message: string,
    /** HTTP status, or 0 when the server could not be reached. */
    readonly status: number
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type QueryParams = Record<string, string | undefined>;

let onSessionExpired: (() => void) | undefined;

/** Registers what to do when the backend no longer accepts the saved login. */
export function setSessionExpiredHandler(handler: (() => void) | undefined): void {
  onSessionExpired = handler;
}

function buildUrl(path: string, query: QueryParams = {}): string {
  const params = Object.entries(query)
    .filter(([, value]) => value)
    .map(([key, value]) => `${key}=${encodeURIComponent(value as string)}`);

  return `${API_URL}${path}${params.length > 0 ? `?${params.join('&')}` : ''}`;
}

async function request<T>(
  method: string,
  path: string,
  { body, query }: { body?: object; query?: QueryParams } = {}
): Promise<T> {
  const token = await TokenStorage.get();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  let result: ApiResponse<T> | null;

  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body && JSON.stringify(body),
      signal: controller.signal,
    });
    const text = await response.text();
    result = parseJson<ApiResponse<T>>(text);
  } catch {
    throw new ApiError(
      'Could not reach the EventHub server. Check your connection and try again.',
      0
    );
  } finally {
    clearTimeout(timeout);
  }

  if (response.ok && result?.success) {
    return result.data as T;
  }

  // Without a token, 401 only means that a login attempt failed.
  if (response.status === 401 && token) {
    await TokenStorage.clear();
    onSessionExpired?.();
    throw new ApiError('Your session has expired. Please sign in again.', 401);
  }

  throw new ApiError(
    result?.errors?.join('\n') || result?.message || 'Something went wrong. Please try again.',
    response.status
  );
}

function parseJson<T>(text: string): T | null {
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export const apiClient = {
  get: <T>(path: string, query?: QueryParams) => request<T>('GET', path, { query }),
  post: <T>(path: string, body: object) => request<T>('POST', path, { body }),
  put: <T>(path: string, body: object) => request<T>('PUT', path, { body }),
  delete: <T>(path: string) => request<T>('DELETE', path),
};
