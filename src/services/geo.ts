import { geoAutocomplete, geoPlace, geoReverse, geoRoute, geoStatus } from './api';
import { haversineKm, estimateMinutes } from '../utils/pricing';

export type Coord = { latitude: number; longitude: number };

export interface PlaceResult {
  id: string;
  name: string;
  address: string;
  /** Present for local results; live results resolve coordinates via resolvePlace(). */
  latitude?: number;
  longitude?: number;
  placeId?: string;
}

export interface RouteInfo {
  distanceKm: number;
  durationMin: number;
  points: Coord[];
  /** false when we fell back to a straight line (no Maps key / offline). */
  live: boolean;
}

/**
 * Offline list used when the server has no Google Maps key or can't be
 * reached, so search still works in dev and degrades gracefully in production.
 */
export const POPULAR_PLACES: PlaceResult[] = [
  { id: 'accra-mall', name: 'Accra Mall', address: 'Spintex Road, Accra', latitude: 5.6219, longitude: -0.1734 },
  { id: 'kia', name: 'Kotoka International Airport', address: 'Airport City, Accra', latitude: 5.6052, longitude: -0.1668 },
  { id: 'legon', name: 'University of Ghana', address: 'Legon, Accra', latitude: 5.6508, longitude: -0.187 },
  { id: 'osu', name: 'Oxford Street', address: 'Osu, Accra', latitude: 5.5560, longitude: -0.1826 },
  { id: 'makola', name: 'Makola Market', address: 'Central Accra', latitude: 5.5480, longitude: -0.2087 },
  { id: 'circle', name: 'Kwame Nkrumah Interchange', address: 'Circle, Accra', latitude: 5.5701, longitude: -0.2149 },
  { id: 'achimota', name: 'Achimota Retail Centre', address: 'Achimota, Accra', latitude: 5.6276, longitude: -0.2264 },
  { id: 'tema-comm1', name: 'Tema Community 1', address: 'Tema, Greater Accra', latitude: 5.6698, longitude: -0.0166 },
  { id: 'kumasi-kejetia', name: 'Kejetia Market', address: 'Kumasi, Ashanti', latitude: 6.6950, longitude: -1.6250 },
  { id: 'knust', name: 'KNUST', address: 'Kumasi, Ashanti', latitude: 6.6745, longitude: -1.5716 },
  { id: 'cape-coast', name: 'Cape Coast Castle', address: 'Cape Coast, Central Region', latitude: 5.1036, longitude: -1.2416 },
  { id: 'takoradi', name: 'Takoradi Market Circle', address: 'Takoradi, Western Region', latitude: 4.8970, longitude: -1.7590 },
];

let configured: boolean | null = null;
let configuredAt = 0;

/** Whether the backend can do live Maps lookups (cached for 5 minutes). */
export async function mapsAvailable(): Promise<boolean> {
  if (configured !== null && Date.now() - configuredAt < 5 * 60 * 1000) return configured;
  try {
    const res = await geoStatus();
    configured = !!res.data?.configured;
  } catch {
    configured = false;
  }
  configuredAt = Date.now();
  return configured;
}

/** A Places "session" groups keystrokes + the final details call into one billed session. */
export const newSearchSession = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

const localSearch = (query: string, near?: Coord | null) => {
  const q = query.trim().toLowerCase();
  const list = POPULAR_PLACES.filter((p) => !q || p.name.toLowerCase().includes(q) || p.address.toLowerCase().includes(q));
  if (near) list.sort((a, b) => haversineKm(near, a as Coord) - haversineKm(near, b as Coord));
  return list.slice(0, 8);
};

export async function searchPlaces(query: string, near?: Coord | null, session?: string): Promise<PlaceResult[]> {
  if (query.trim().length < 2 || !(await mapsAvailable())) return localSearch(query, near);
  try {
    const res = await geoAutocomplete(query.trim(), near ? { lat: near.latitude, lng: near.longitude } : undefined, session);
    return (res.data?.results ?? []).map((r: any) => ({ id: r.placeId, placeId: r.placeId, name: r.name, address: r.address }));
  } catch {
    return localSearch(query, near);
  }
}

/** Fills in coordinates for a live search result. */
export async function resolvePlace(p: PlaceResult, session?: string): Promise<PlaceResult & Coord> {
  if (p.latitude != null && p.longitude != null) return p as PlaceResult & Coord;
  const res = await geoPlace(p.placeId!, session);
  const d = res.data.place;
  return { ...p, latitude: d.lat, longitude: d.lng, address: p.address || d.address };
}

/** Human-readable label for coordinates, or null if unavailable. */
export async function addressFor(c: Coord): Promise<string | null> {
  if (!(await mapsAvailable())) return null;
  try {
    const res = await geoReverse(c.latitude, c.longitude);
    return res.data?.address ?? null;
  } catch {
    return null;
  }
}

const straightLine = (from: Coord, to: Coord, via: Coord[] = []): RouteInfo => {
  const pts = [from, ...via, to];
  let km = 0;
  for (let i = 1; i < pts.length; i++) km += haversineKm(pts[i - 1], pts[i]);
  km *= 1.25; // roads are longer than the crow flies (matches the backend's ROAD_FACTOR)
  return { distanceKm: Math.round(km * 10) / 10, durationMin: estimateMinutes(km), points: pts, live: false };
};

export async function routeBetween(from: Coord, to: Coord, via: Coord[] = []): Promise<RouteInfo> {
  if (!(await mapsAvailable())) return straightLine(from, to, via);
  try {
    const ll = (c: Coord) => ({ lat: c.latitude, lng: c.longitude });
    const res = await geoRoute(ll(from), ll(to), via.map(ll));
    const r = res.data.route;
    return {
      distanceKm: r.distanceKm,
      durationMin: r.durationMin,
      points: r.points.map((p: any) => ({ latitude: p.lat, longitude: p.lng })),
      live: true,
    };
  } catch {
    return straightLine(from, to, via);
  }
}

/** Region that frames all the given points with some breathing room. */
export function regionFor(points: Coord[], minDelta = 0.02) {
  const lats = points.map((p) => p.latitude);
  const lngs = points.map((p) => p.longitude);
  const minLat = Math.min(...lats); const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs); const maxLng = Math.max(...lngs);
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max(minDelta, (maxLat - minLat) * 1.5),
    longitudeDelta: Math.max(minDelta, (maxLng - minLng) * 1.5),
  };
}
