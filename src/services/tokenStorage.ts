import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const TOKEN_KEY = 'eventhub.token';

/**
 * Keeps the login token between app restarts.
 *
 * Phones use the system's encrypted storage. Browsers do not offer that, so
 * the web version uses localStorage.
 */
export const TokenStorage = {
  async get(): Promise<string | null> {
    return Platform.OS === 'web'
      ? localStorage.getItem(TOKEN_KEY)
      : SecureStore.getItemAsync(TOKEN_KEY);
  },

  async set(token: string): Promise<void> {
    if (Platform.OS === 'web') {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      await SecureStore.setItemAsync(TOKEN_KEY, token);
    }
  },

  async clear(): Promise<void> {
    if (Platform.OS === 'web') {
      localStorage.removeItem(TOKEN_KEY);
    } else {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
    }
  },
};
