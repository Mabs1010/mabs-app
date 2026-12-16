import { createNavigationContainerRef } from '@react-navigation/native';
import { useAuthStore } from '../store/authStore';
import { useRideStore } from '../store/rideStore';

export const navigationRef = createNavigationContainerRef<any>();

type NotificationData = { screen?: string; rideId?: string; type?: string };

/** Navigate to whatever a tapped notification is about. */
export function openFromNotification(data: NotificationData = {}) {
  const go = () => {
    if (!navigationRef.isReady()) return false;
    const isDriver = useAuthStore.getState().user?.role === 'driver';
    const activeRide = useRideStore.getState().rideId;
    const nav = navigationRef as any;
    switch (data.screen) {
      case 'RideTracking':
        if (!isDriver && data.rideId && data.rideId === activeRide) nav.navigate('RideTracking');
        else if (!isDriver && data.rideId) {
          // e.g. a scheduled ride that was just dispatched: load it, else show Trips
          import('../services/rides').then(({ resumeRide }) => resumeRide(data.rideId!)).then((ok) => {
            if (!ok) nav.navigate('MainTabs', { screen: 'RideHistory' }, { pop: true });
          });
        } else nav.navigate(isDriver ? 'DriverTabs' : 'MainTabs', { screen: isDriver ? 'DriverHome' : 'RideHistory' });
        break;
      case 'RideHistory':
        nav.navigate(isDriver ? 'DriverTabs' : 'MainTabs', { screen: 'RideHistory' });
        break;
      case 'Chat':
        nav.navigate('Chat', data.rideId ? { rideId: data.rideId } : undefined);
        break;
      case 'Wallet':
        if (!isDriver) nav.navigate('MainTabs', { screen: 'Wallet' }, { pop: true });
        break;
      case 'DriverHome':
        if (isDriver) nav.navigate('DriverTabs', { screen: 'DriverHome' }, { pop: true });
        break;
      default:
        nav.navigate('Notifications');
    }
    return true;
  };
  // On a cold start the navigator may not be mounted yet.
  if (!go()) setTimeout(go, 800);
}
