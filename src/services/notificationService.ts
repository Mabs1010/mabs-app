import { useEffect } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { updatePushToken } from './api';
import { isLiveSession } from './socket';
import { useAuthStore } from '../store/authStore';
import { useSettingsStore } from '../store/settingsStore';
import { navigationRef, openFromNotification } from '../navigation/navigationRef';

/**
 * Push notifications.
 *
 * - The device's Expo push token is registered with the API while a real
 *   account is signed in and notifications are on in Settings; turning them
 *   off unregisters it.
 * - Tapping a notification opens the screen it is about (ride, chat, wallet…).
 * - Remote push needs a development/EAS build; in Expo Go and on web only the
 *   local notifications below work, and registration quietly does nothing.
 */

Notifications.setNotificationHandler({
  handleNotification: async (n) => {
    // Don't banner a chat message for the chat that's already open.
    const data: any = n.request.content.data ?? {};
    const route = navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined;
    const quiet = data.type === 'chat' && route === 'Chat';
    return {
      shouldShowAlert: !quiet,
      shouldShowBanner: !quiet,
      shouldShowList: true,
      shouldPlaySound: !quiet,
      shouldSetBadge: false,
    };
  },
});

async function ensureAndroidChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('rides', {
    name: 'Rides and trips',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 200, 120, 200],
    lightColor: '#D4A017',
  });
}

export async function registerForPushNotifications(): Promise<string | null> {
  if (Platform.OS === 'web' || !Device.isDevice) return null;
  try {
    await ensureAndroidChannel();
    const { status: existing } = await Notifications.getPermissionsAsync();
    const status = existing === 'granted' ? existing : (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted') return null;
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? (Constants as any).easConfig?.projectId;
    const token = (await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined)).data;
    return token;
  } catch {
    return null; // Expo Go / simulator / no network
  }
}

/** Keeps the server's push token for this device in step with sign-in and Settings. Mount once. */
export function usePushRegistration() {
  const token = useAuthStore((s) => s.token);
  const enabled = useSettingsStore((s) => s.notifications);

  useEffect(() => {
    if (!isLiveSession()) return;
    let cancelled = false;
    (async () => {
      if (!enabled) { updatePushToken('').catch(() => {}); return; }
      const pushToken = await registerForPushNotifications();
      if (pushToken && !cancelled) updatePushToken(pushToken).catch(() => {});
    })();
    return () => { cancelled = true; };
  }, [token, enabled]);

  // Open the right screen when a notification is tapped (also on cold start).
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      openFromNotification(r.notification.request.content.data as any);
    });
    Notifications.getLastNotificationResponseAsync().then((r) => {
      if (r) openFromNotification(r.notification.request.content.data as any);
    }).catch(() => {});
    return () => sub.remove();
  }, []);
}

export const scheduleLocalNotification = async (title: string, body: string, seconds = 1) => {
  if (Platform.OS === 'web') return;
  try {
    await ensureAndroidChannel();
    await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: 'default' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds, channelId: 'rides' } as any,
    });
  } catch { /* silent */ }
};

/** Local ride updates — only used in demo mode; live rides get server pushes instead. */
export const sendRideNotification = (status: string) => {
  if (isLiveSession()) return;
  const messages: Record<string, { title: string; body: string }> = {
    driver_found:    { title: 'Driver found', body: 'Your MABS driver is on the way.' },
    driver_arriving: { title: 'Your driver is here', body: 'Your driver is waiting at the pickup point.' },
    in_ride:         { title: 'Trip started', body: 'Enjoy your MABS ride.' },
    completed:       { title: 'Trip complete', body: 'Thanks for riding with MABS. Rate your trip.' },
    cancelled:       { title: 'Ride cancelled', body: 'Your ride was cancelled.' },
  };
  const msg = messages[status];
  if (msg) scheduleLocalNotification(msg.title, msg.body);
};
