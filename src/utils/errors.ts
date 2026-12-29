import { ApiError } from '../services/apiClient';

/** Returns a message that can be shown to the user for any error. */
export function getErrorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Something went wrong. Please try again.';
}
