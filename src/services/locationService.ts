import * as Location from 'expo-location';

export const requestLocationPermission = async (): Promise<boolean> => {
  const { status } = await Location.requestForegroundPermissionsAsync();
  return status === 'granted';
};

export const getCurrentLocation = async (): Promise<{ latitude: number; longitude: number }> => {
  const location = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.High,
  });
  return {
    latitude: location.coords.latitude,
    longitude: location.coords.longitude,
  };
};

/**
 * Starts watching the device location and returns a stop function.
 * (The old version returned the subscription synchronously, before
 * watchPositionAsync had resolved, so it was always null and the watch
 * could never be removed — a battery/memory leak.)
 */
export const watchLocation = (
  callback: (coords: { latitude: number; longitude: number }) => void,
): (() => void) => {
  let sub: Location.LocationSubscription | null = null;
  let stopped = false;
  Location.watchPositionAsync(
    { accuracy: Location.Accuracy.High, distanceInterval: 10 },
    (loc) => callback(loc.coords),
  ).then((s) => {
    if (stopped) s.remove();
    else sub = s;
  }).catch(() => { /* permission denied or location unavailable */ });
  return () => {
    stopped = true;
    sub?.remove();
  };
};

let warned = false;
/** Shows the "location needed" message at most once per app session. */
export const warnLocationOnce = (show: () => void) => {
  if (warned) return;
  warned = true;
  show();
};
