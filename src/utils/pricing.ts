import { VEHICLE_TYPES } from './constants';

/** Straight-line distance between two coordinates, in km. */
export const haversineKm = (
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): number => {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
};

/**
 * Local fare estimate using the same rates as the backend's /rides/estimate.
 * Used for showing a per-vehicle price and as the offline/demo fallback —
 * the backend remains the source of truth for the charged price.
 */
export const estimateFare = (vehicleTypeId: string, distanceKm: number): number => {
  const v = VEHICLE_TYPES.find((t) => t.id === vehicleTypeId) ?? VEHICLE_TYPES[0];
  return Math.round(v.baseFare + v.pricePerKm * distanceKm);
};

/** Rough city-driving ETA in minutes for a distance. */
export const estimateMinutes = (distanceKm: number): number =>
  Math.max(1, Math.round(distanceKm * 2.5));
