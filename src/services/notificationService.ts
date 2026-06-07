import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export const registerForPushNotifications = async (): Promise<string | null> => {
  if (!Device.isDevice) return null;

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') return null;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('mabs-rides', {
      name: 'MABS Ride Updates',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#6A0DAD',
      sound: 'default',
    });
  }

  try {
    const token = (await Notifications.getExpoPushTokenAsync()).data;
    return token;
  } catch {
    return null;
  }
};

export const scheduleLocalNotification = async (title: string, body: string, seconds = 1) => {
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: 'default' },
      trigger: { seconds } as any,
    });
  } catch { /* silent */ }
};

export const sendRideNotification = (status: string) => {
  const messages: Record<string, { title: string; body: string }> = {
    driver_found: { title: '🚗 Driver Found!', body: 'Your MABS driver is on the way.' },
    driver_arriving: { title: '📍 Driver Arriving', body: 'Your driver is almost at your pickup point.' },
    in_ride: { title: '🛣️ Ride Started', body: 'Enjoy your MABS ride!' },
    completed: { title: '✅ Ride Complete', body: 'Thanks for riding with MABS. Rate your trip!' },
    cancelled: { title: '❌ Ride Cancelled', body: 'Your ride was cancelled.' },
  };
  const msg = messages[status];
  if (msg) scheduleLocalNotification(msg.title, msg.body);
};
