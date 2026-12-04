import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { StyleSheet, View } from 'react-native';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { colors } from '../ui';
import * as StandIn from './StandInMap';

/**
 * Web maps: Leaflet with raster tiles (OpenStreetMap by default — set
 * EXPO_PUBLIC_MAP_TILES to use another provider). Same API as the native
 * react-native-maps wrapper, so screens don't change. Custom markers are real
 * React views portalled into Leaflet's marker elements. If Leaflet can't start
 * (very old browser), the drawn stand-in map is used instead.
 */
export const PROVIDER_GOOGLE = null;

type Region = { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number };
type Coord = { latitude: number; longitude: number };

// The default is the OpenStreetMap tile server, which is fine for development
// and light use but not for a busy production site (see the OSM tile usage
// policy). For production, point EXPO_PUBLIC_MAP_TILES at a keyed provider
// (MapTiler, Stadia, Mapbox…) and set EXPO_PUBLIC_MAP_ATTRIBUTION to match.
// (CARTO's free basemaps now need an API key and draw "API KEY REQUIRED".)
const TILES = process.env.EXPO_PUBLIC_MAP_TILES ?? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION = process.env.EXPO_PUBLIC_MAP_ATTRIBUTION
  ?? '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

// Tone the standard map down to the MABS palette: mostly neutral, a little
// warm, softer contrast, so gold/espresso markers and routes stand out. (The
// phone app does the same with a Google Maps style / Apple's muted map.)
// Only applied to the default OSM tiles; a custom provider keeps its own look.
const TONE_TILES = !process.env.EXPO_PUBLIC_MAP_TILES;
if (typeof document !== 'undefined' && !document.getElementById('mabs-map-css')) {
  const css = document.createElement('style');
  css.id = 'mabs-map-css';
  css.textContent = `
    .mabs-tiles { filter: grayscale(0.82) sepia(0.28) saturate(1.15) brightness(1.06) contrast(0.9); }
    .leaflet-container { background: #EFEAE2; font-family: inherit; }
    .leaflet-control-attribution { background: rgba(250,247,242,0.8) !important; color: #8C7B6E; font-size: 10px; }
    .leaflet-control-attribution a { color: #8A6200; }
  `;
  document.head.appendChild(css);
}

const MapCtx = createContext<L.Map | null>(null);

/**
 * Leaflet deletes a map's panes when it is removed. Markers/lines whose
 * effects run just after (fast navigation, React's dev double-mount) must
 * not touch it, or Leaflet throws "reading 'appendChild' of undefined".
 */
const alive = (m: L.Map | null): m is L.Map => !!m && !!(m as any)._mapPane;

const zoomFor = (r: Region, heightPx: number) => {
  // latitudeDelta degrees should span the map height
  const degPerPx = r.latitudeDelta / Math.max(heightPx, 200);
  const z = Math.log2(360 / (degPerPx * 256));
  return Math.max(3, Math.min(18, Math.round(z)));
};

const DEFAULT_REGION: Region = { latitude: 5.6037, longitude: -0.187, latitudeDelta: 0.05, longitudeDelta: 0.05 };

export function SafeMapView(props: {
  style?: any; children?: React.ReactNode; region?: Region; showsUserLocation?: boolean;
  centerOffsetY?: number; fitTo?: Coord[]; [key: string]: any;
}) {
  const { style, children, region, showsUserLocation, centerOffsetY = 0, fitTo } = props;
  const host = useRef<any>(null);
  const [map, setMap] = useState<L.Map | null>(null);
  const [failed, setFailed] = useState(false);
  const r = region ?? DEFAULT_REGION;
  const bottomPad = centerOffsetY < 0 ? -centerOffsetY * 2 : 0;

  useEffect(() => {
    const el: HTMLElement | null = host.current;
    if (!el) return;
    try {
      const m = L.map(el, { zoomControl: false, attributionControl: true, preferCanvas: true });
      L.tileLayer(TILES, { attribution: ATTRIBUTION, maxZoom: 19, subdomains: 'abc', className: TONE_TILES ? 'mabs-tiles' : '' }).addTo(m);
      m.attributionControl.setPrefix(false);
      m.setView([r.latitude, r.longitude], zoomFor(r, el.clientHeight));
      setMap(m);
      // keep tiles correct when the container resizes (sheets, rotations)
      const ro = new ResizeObserver(() => m.invalidateSize());
      ro.observe(el);
      return () => { ro.disconnect(); m.remove(); setMap(null); };
    } catch {
      setFailed(true);
    }
  }, []);

  // Follow region / fitTo changes; shift the centre above any bottom sheet.
  const fitKey = fitTo?.map((p) => `${p.latitude.toFixed(5)},${p.longitude.toFixed(5)}`).join('|');
  const regionKey = `${r.latitude.toFixed(5)},${r.longitude.toFixed(5)},${r.latitudeDelta.toFixed(4)}`;
  useEffect(() => {
    if (!alive(map)) return;
    const el = map.getContainer();
    if (fitTo && fitTo.length > 1) {
      const b = L.latLngBounds(fitTo.map((p) => [p.latitude, p.longitude] as [number, number]));
      map.fitBounds(b, { paddingTopLeft: [60, 70], paddingBottomRight: [60, 70 + bottomPad], maxZoom: 16, animate: true });
    } else {
      const z = zoomFor(r, el.clientHeight);
      const target = map.project([r.latitude, r.longitude], z).add([0, bottomPad / 2]);
      map.setView(map.unproject(target, z), z, { animate: true });
    }
  }, [map, fitKey, regionKey, bottomPad]);

  if (failed) return <StandIn.SafeMapView {...props} />;

  return (
    <View style={[styles.map, style]}>
      <View ref={host} style={StyleSheet.absoluteFill} />
      <MapCtx.Provider value={map}>
        {map ? children : null}
        {map && showsUserLocation ? <UserDot map={map} at={r} /> : null}
      </MapCtx.Provider>
    </View>
  );
}

function UserDot({ map, at }: { map: L.Map; at: Coord }) {
  useEffect(() => {
    if (!alive(map)) return;
    const halo = L.circleMarker([at.latitude, at.longitude], { radius: 18, stroke: false, fillColor: colors.info, fillOpacity: 0.16 }).addTo(map);
    const dot = L.circleMarker([at.latitude, at.longitude], { radius: 7, color: '#fff', weight: 3, fillColor: colors.info, fillOpacity: 1 }).addTo(map);
    return () => { if (alive(map)) { halo.remove(); dot.remove(); } };
  }, [map, at.latitude, at.longitude]);
  return null;
}

/** A React view as a map marker (centred on the coordinate). */
export function SafeMarker({ coordinate, children, title }: { coordinate?: Coord; title?: string; children?: React.ReactNode; [k: string]: any }) {
  const map = useContext(MapCtx);
  const el = useMemo(() => {
    const d = document.createElement('div');
    d.style.cssText = 'display:flex;align-items:center;justify-content:center;transform:translate(-50%,-50%);';
    return d;
  }, []);
  const marker = useRef<L.Marker | null>(null);

  useEffect(() => {
    if (!alive(map) || !coordinate) return;
    const icon = L.divIcon({ html: el, className: 'mabs-marker', iconSize: [0, 0] });
    marker.current = L.marker([coordinate.latitude, coordinate.longitude], { icon, title, keyboard: false, interactive: false }).addTo(map);
    return () => { if (alive(map)) marker.current?.remove(); marker.current = null; };
  }, [map]);

  useEffect(() => {
    if (coordinate && alive(map)) marker.current?.setLatLng([coordinate.latitude, coordinate.longitude]);
  }, [coordinate?.latitude, coordinate?.longitude]);

  if (!map || !coordinate || !children) return null;
  return createPortal(children as any, el);
}

export function SafePolyline({ coordinates, strokeColor = colors.espresso, strokeWidth = 4 }: {
  coordinates?: Coord[]; strokeColor?: string; strokeWidth?: number; [k: string]: any;
}) {
  const map = useContext(MapCtx);
  const key = coordinates?.map((c) => `${c.latitude.toFixed(5)},${c.longitude.toFixed(5)}`).join('|');
  useEffect(() => {
    if (!alive(map) || !coordinates || coordinates.length < 2) return;
    const pts = coordinates.map((c) => [c.latitude, c.longitude] as [number, number]);
    const casing = L.polyline(pts, { color: '#ffffff', weight: strokeWidth + 4, opacity: 0.9, lineCap: 'round', lineJoin: 'round' }).addTo(map);
    const line = L.polyline(pts, { color: strokeColor, weight: strokeWidth, lineCap: 'round', lineJoin: 'round' }).addTo(map);
    return () => { if (alive(map)) { casing.remove(); line.remove(); } };
  }, [map, key, strokeColor, strokeWidth]);
  return null;
}

const styles = StyleSheet.create({
  map: { backgroundColor: '#EFEAE2', overflow: 'hidden', minHeight: 200 },
});
