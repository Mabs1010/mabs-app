/**
 * Notification service — safely stubbed for Expo Go compatibility.
 * Full push notifications require a development build (EAS Build).
 * Local in-app toasts work fine in Expo Go.
 */

// Lazy-load expo-notifications only when native binary is available
let Notifications: any = null;
let Device: any = null;

const tryLoadNotifications = () => {
  if (Notifications) return true;
  try {
    Notifications = require('expo-notifications');
    Device = require('expo-device');
    // Only set handler if module loaded successfully
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
    return true;
  } catch {
    return false;
  }
};

export const registerForPushNotifications = async (): Promise<string | null> => {
  if (!tryLoadNotifications()) return null;
  try {
    if (!Device.isDevice) return null;
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') return null;
    const token = (await Notifications.getExpoPushTokenAsync()).data;
    return token;
  } catch {
    return null;
  }
};

export const scheduleLocalNotification = async (title: string, body: string, seconds = 1) => {
  if (!tryLoadNotifications()) return;
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: 'default' },
      trigger: { seconds } as any,
    });
  } catch { /* silent */ }
};

export const sendRideNotification = (status: string) => {
  const messages: Record<string, { title: string; body: string }> = {
    driver_found:    { title: 'Driver found', body: 'Your MABS driver is on the way.' },
    driver_arriving: { title: 'Driver arriving', body: 'Your driver is almost at your pickup point.' },
    in_ride:         { title: 'Trip started', body: 'Enjoy your MABS ride.' },
    completed:       { title: 'Trip complete', body: 'Thanks for riding with MABS. Rate your trip.' },
    cancelled:       { title: 'Ride cancelled', body: 'Your ride was cancelled.' },
  };
  const msg = messages[status];
  if (msg) scheduleLocalNotification(msg.title, msg.body);
};
