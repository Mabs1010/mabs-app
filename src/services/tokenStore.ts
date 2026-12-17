import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * The sign-in token lives in the phone's encrypted storage (Android Keystore /
 * iOS Keychain), not in plain AsyncStorage where a rooted phone or a backup
 * could read it. The web version has no secure store and keeps localStorage.
 *
 * Tokens saved by older versions in AsyncStorage are moved over once.
 */
const KEY = 'mabs_session_token';
const LEGACY_KEY = 'token';
const secure = Platform.OS !== 'web';

let cached: string | null | undefined;

export async function getToken(): Promise<string | null> {
  if (cached !== undefined) return cached;
  if (!secure) return (cached = await AsyncStorage.getItem(LEGACY_KEY));
  let token = await SecureStore.getItemAsync(KEY);
  if (!token) {
    const legacy = await AsyncStorage.getItem(LEGACY_KEY);
    if (legacy) {
      await SecureStore.setItemAsync(KEY, legacy);
      token = legacy;
    }
  }
  await AsyncStorage.removeItem(LEGACY_KEY).catch(() => {});
  return (cached = token);
}

export async function setToken(token: string): Promise<void> {
  cached = token;
  if (!secure) return AsyncStorage.setItem(LEGACY_KEY, token);
  await SecureStore.setItemAsync(KEY, token);
}

export async function clearToken(): Promise<void> {
  cached = null;
  if (secure) await SecureStore.deleteItemAsync(KEY).catch(() => {});
  await AsyncStorage.removeItem(LEGACY_KEY).catch(() => {});
}
