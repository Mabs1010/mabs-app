/**
 * Greater Accra Region (approximate), for showing the right hire day rate.
 * The server decides the real price with the same boundary:
 * keep in sync with mabs-backend/src/utils/zones.js.
 */
const GREATER_ACCRA: [number, number][] = [
  [5.40, -0.40], [5.60, -0.405], [5.72, -0.37], [5.78, -0.30], [5.82, -0.19],
  [5.95, -0.08], [6.07, 0.02], [6.15, 0.25], [6.10, 0.45], [5.95, 0.62],
  [5.80, 0.68], [5.40, 0.70],
];

export function isInGreaterAccra(lat: number, lng: number) {
  let inside = false;
  for (let i = 0, j = GREATER_ACCRA.length - 1; i < GREATER_ACCRA.length; j = i++) {
    const [yi, xi] = GREATER_ACCRA[i];
    const [yj, xj] = GREATER_ACCRA[j];
    if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export type HireZone = 'inside' | 'outside';
export type HireRates = Record<string, { insideAccra: number; outsideAccra: number }>;

/** 'inside' only when both ends of the trip are in Greater Accra. */
export const hireZone = (a?: { lat: number; lng: number }, b?: { lat: number; lng: number }): HireZone =>
  a && b && isInGreaterAccra(a.lat, a.lng) && isInGreaterAccra(b.lat, b.lng) ? 'inside' : 'outside';

/** Car hire fuel rule, shown wherever a hire is priced or confirmed. */
export const FUEL_POLICY = 'Full to full: the car comes with a full tank. Fill it back up at the end of your trip.';
