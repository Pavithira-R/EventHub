import Constants from 'expo-constants';
import { Platform } from 'react-native';

const API_PORT = 5000;

interface ApiUrlOptions {
  /** Address set in EXPO_PUBLIC_API_URL, used as it is when present. */
  configuredUrl?: string;
  platform: string;
  /** Address of the Expo development server, e.g. "192.168.1.5:8081". */
  devServer?: string;
}

/**
 * Works out where the backend is running.
 *
 * In development the backend runs on the same computer as Expo, so the app
 * reuses that computer's address. This lets a real phone reach the backend
 * over Wi-Fi without any setup.
 */
export function resolveApiUrl({ configuredUrl, platform, devServer }: ApiUrlOptions): string {
  if (configuredUrl) {
    return configuredUrl.replace(/\/+$/, '');
  }

  let host = devServer?.split(':')[0] || 'localhost';

  // On an Android emulator "localhost" is the emulator, and 10.0.2.2 the computer.
  if (platform === 'android' && (host === 'localhost' || host === '127.0.0.1')) {
    host = '10.0.2.2';
  }

  return `http://${host}:${API_PORT}/api`;
}

export const API_URL = resolveApiUrl({
  configuredUrl: process.env.EXPO_PUBLIC_API_URL,
  platform: Platform.OS,
  devServer: Constants.expoConfig?.hostUri,
});
