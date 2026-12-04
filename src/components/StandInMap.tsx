import React, { createContext, useContext, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Svg, { Path, Rect, G } from 'react-native-svg';
import { colors } from '../ui';

/**
 * Map stand-in until react-native-maps is wired up in an EAS build.
 * Draws a neutral vector street map and places markers at their real
 * coordinates relative to `region`, so screens look and behave like a map.
 */

export const PROVIDER_GOOGLE = null;

type Region = { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number };
const MapCtx = createContext<{ region: Region; w: number; h: number; cy: number } | null>(null);

const DEFAULT_REGION: Region = { latitude: 5.6037, longitude: -0.187, latitudeDelta: 0.05, longitudeDelta: 0.05 };

export function SafeMapView({
  style, children, region, showsUserLocation, centerOffsetY = 0, fitTo,
}: {
  style?: any; children?: React.ReactNode; region?: Region; showsUserLocation?: boolean;
  /** Shift the map centre (px) — e.g. upward when a bottom sheet covers part of the map. */
  centerOffsetY?: number;
  /** Frame these points instead of using `region`. */
  fitTo?: { latitude: number; longitude: number }[];
  [key: string]: any;
}) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  const cy = size.h / 2 + centerOffsetY;
  // Usable map height (above a bottom sheet) when the centre is shifted up.
  const visibleH = Math.max(120, size.h + 2 * Math.min(0, centerOffsetY));
  const r = fitTo && fitTo.length > 1 && size.w > 0 ? frame(fitTo, size.w, visibleH, size.h) : region ?? DEFAULT_REGION;

  return (
    <View style={[styles.map, style]} onLayout={onLayout}>
      <Svg width="100%" height="100%" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill}>
        <Rect x="0" y="0" width="400" height="400" fill="#EFEAE2" />
        {/* water */}
        <Path d="M0 330 C 80 310, 150 352, 230 336 S 360 300, 400 318 L 400 400 L 0 400 Z" fill="#D5E6EE" />
        {/* parks */}
        <Rect x="250" y="40" width="90" height="60" rx="10" fill="#DDEBD3" />
        <Rect x="40" y="200" width="70" height="50" rx="10" fill="#DDEBD3" />
        {/* minor streets */}
        <G stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round">
          <Path d="M0 60 H400" /><Path d="M0 140 H400" /><Path d="M0 270 H400" />
          <Path d="M70 0 V330" /><Path d="M150 0 V320" /><Path d="M300 0 V310" /><Path d="M370 0 V310" />
          <Path d="M200 140 L 260 270" />
        </G>
        {/* main roads */}
        <G stroke="#F6E2A6" strokeWidth="11" strokeLinecap="round" fill="none">
          <Path d="M-10 205 C 90 190, 180 220, 260 195 S 380 170, 410 180" />
          <Path d="M225 -10 C 215 80, 240 150, 220 230 S 200 300, 210 340" />
        </G>
        <G stroke="#E9C766" strokeWidth="2" strokeLinecap="round" fill="none" opacity={0.6}>
          <Path d="M-10 205 C 90 190, 180 220, 260 195 S 380 170, 410 180" />
          <Path d="M225 -10 C 215 80, 240 150, 220 230 S 200 300, 210 340" />
        </G>
      </Svg>

      <MapCtx.Provider value={{ region: r, w: size.w, h: size.h, cy }}>
        {size.w > 0 ? children : null}
      </MapCtx.Provider>

      {showsUserLocation && size.w > 0 ? (
        <View pointerEvents="none" style={[styles.userWrap, { left: size.w / 2 - 22, top: cy - 22 }]}>
          <View style={styles.userHalo} />
          <View style={styles.userDot} />
        </View>
      ) : null}
    </View>
  );
}

/** Region (same lat/lng scale in px) that fits all points inside the visible area. */
function frame(points: { latitude: number; longitude: number }[], w: number, visibleH: number, h: number): Region {
  const lats = points.map((p) => p.latitude);
  const lngs = points.map((p) => p.longitude);
  const spanLat = Math.max(0.004, Math.max(...lats) - Math.min(...lats));
  const spanLng = Math.max(0.004, Math.max(...lngs) - Math.min(...lngs));
  // degrees per pixel needed on each axis, with ~30% margin
  const dpp = Math.max(spanLng / (w * 0.7), spanLat / (visibleH * 0.7));
  return {
    latitude: (Math.max(...lats) + Math.min(...lats)) / 2,
    longitude: (Math.max(...lngs) + Math.min(...lngs)) / 2,
    latitudeDelta: dpp * h,
    longitudeDelta: dpp * w,
  };
}

export function SafeMarker({
  coordinate, children,
}: { coordinate?: { latitude: number; longitude: number }; title?: string; children?: React.ReactNode; [key: string]: any }) {
  const ctx = useContext(MapCtx);
  if (!ctx || !coordinate || !children) return null;
  const { region, w, h, cy } = ctx;
  const x = w / 2 + ((coordinate.longitude - region.longitude) / region.longitudeDelta) * w;
  const y = cy - ((coordinate.latitude - region.latitude) / region.latitudeDelta) * h;
  if (x < -40 || y < -40 || x > w + 40 || y > h + 40) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: x - 18, top: y - 18 }}>
      {children}
    </View>
  );
}

export function SafePolyline({
  coordinates, strokeColor = colors.espresso, strokeWidth = 4,
}: { coordinates?: { latitude: number; longitude: number }[]; strokeColor?: string; strokeWidth?: number; [key: string]: any }) {
  const ctx = useContext(MapCtx);
  if (!ctx || !coordinates || coordinates.length < 2) return null;
  const { region, w, cy, h } = ctx;
  const pts = coordinates.map((c) => {
    const x = w / 2 + ((c.longitude - region.longitude) / region.longitudeDelta) * w;
    const y = cy - ((c.latitude - region.latitude) / region.latitudeDelta) * h;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const d = 'M' + pts.join(' L');
  return (
    <Svg pointerEvents="none" width={w} height={h} style={StyleSheet.absoluteFill}>
      <Path d={d} stroke="#FFFFFF" strokeWidth={strokeWidth + 4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Path d={d} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  map: { backgroundColor: '#EFEAE2', overflow: 'hidden', minHeight: 200 },
  userWrap: { position: 'absolute', width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  userHalo: { position: 'absolute', width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(37,99,235,0.16)' },
  userDot: { width: 16, height: 16, borderRadius: 8, backgroundColor: colors.info, borderWidth: 3, borderColor: colors.white },
});
