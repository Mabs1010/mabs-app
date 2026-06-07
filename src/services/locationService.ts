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

export const watchLocation = (
  callback: (coords: { latitude: number; longitude: number }) => void,
): Location.LocationSubscription | null => {
  let sub: Location.LocationSubscription | null = null;
  Location.watchPositionAsync(
    { accuracy: Location.Accuracy.High, distanceInterval: 10 },
    (loc) => callback(loc.coords),
  ).then((s) => { sub = s; });
  return sub;
};

export const clearLocationWatch = (sub: Location.LocationSubscription | null) => {
  sub?.remove();
};
