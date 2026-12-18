import React, { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE as GOOGLE } from 'react-native-maps';
import Constants from 'expo-constants';
import { colors } from '../ui';
import * as StandIn from './StandInMap';

/**
 * Native maps (iOS/Android) via react-native-maps. Same API as the web
 * stand-in in MapViewWrapper.tsx, so screens don't care which one they get.
 *
 * Android uses Google Maps (needs GOOGLE_MAPS_ANDROID_KEY at build time);
 * iOS uses Apple Maps unless a Google iOS key is configured.
 */
// Android builds without a Google Maps key (e.g. the demo build) would show a
// blank grey map, so they draw MABS's own stand-in map instead. Expo Go has
// its own key and always uses Google Maps.
const USE_STAND_IN = Platform.OS === 'android'
  && Constants.executionEnvironment !== 'storeClient'
  && !Constants.expoConfig?.extra?.hasGoogleMapsKey;

export const PROVIDER_GOOGLE = USE_STAND_IN ? StandIn.PROVIDER_GOOGLE : GOOGLE;

type Region = { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number };
type Coord = { latitude: number; longitude: number };

// Muted, warm basemap so the gold/espresso markers stand out (Google provider only).
const MAP_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#f2eee7' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#6b5b4e' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#faf7f2' }] },
  { featureType: 'poi', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#dcebd2' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#ffffff' }] },
  { featureType: 'road.arterial', elementType: 'geometry', stylers: [{ color: '#fbf3dc' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#f3d98b' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#e2c15e' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#cfe3ee' }] },
];

function GoogleMapView({
  style, children, region, showsUserLocation, centerOffsetY = 0, fitTo, ...rest
}: {
  style?: any; children?: React.ReactNode; region?: Region; showsUserLocation?: boolean;
  /** Shift the visible centre (px, negative = up), e.g. above a bottom sheet. */
  centerOffsetY?: number;
  /** Frame these points instead of using `region`. */
  fitTo?: Coord[];
  [key: string]: any;
}) {
  const ref = useRef<MapView>(null);
  const [ready, setReady] = useState(false);
  // A bottom padding of P moves the visual centre up by P/2.
  const bottom = centerOffsetY < 0 ? -centerOffsetY * 2 : 0;
  const padding = { top: 0, right: 0, bottom, left: 0 };

  const fitKey = fitTo?.map((p) => `${p.latitude.toFixed(5)},${p.longitude.toFixed(5)}`).join('|');
  const regionKey = region && `${region.latitude.toFixed(5)},${region.longitude.toFixed(5)},${region.latitudeDelta.toFixed(4)}`;

  useEffect(() => {
    if (!ready || !ref.current) return;
    if (fitTo && fitTo.length > 1) {
      ref.current.fitToCoordinates(fitTo, {
        edgePadding: { top: 80, right: 60, bottom: 80 + bottom, left: 60 },
        animated: true,
      });
    } else if (region) {
      ref.current.animateToRegion(region, 450);
    }
  }, [ready, fitKey, regionKey, bottom]);

  return (
    <MapView
      ref={ref}
      style={style ?? StyleSheet.absoluteFill}
      provider={Platform.OS === 'android' ? GOOGLE : undefined}
      initialRegion={region}
      showsUserLocation={showsUserLocation}
      showsMyLocationButton={false}
      showsCompass={false}
      toolbarEnabled={false}
      customMapStyle={Platform.OS === 'android' ? MAP_STYLE : undefined}
      // iOS (Apple Maps): the muted style keeps the map calm under our markers.
      mapType={Platform.OS === 'ios' ? 'mutedStandard' : 'standard'}
      mapPadding={padding}
      onMapReady={() => setReady(true)}
      {...rest}>
      {children}
    </MapView>
  );
}

/**
 * Custom markers render a React view into a bitmap. Tracking view changes is
 * expensive, so it's on briefly (to capture the first render) and then off.
 */
function GoogleMarker({
  coordinate, children, title, anchor,
}: { coordinate?: Coord; title?: string; children?: React.ReactNode; anchor?: { x: number; y: number }; [key: string]: any }) {
  const [track, setTrack] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setTrack(false), 600);
    return () => clearTimeout(t);
  }, []);
  if (!coordinate) return null;
  return (
    <Marker coordinate={coordinate} title={title} anchor={anchor ?? { x: 0.5, y: 0.5 }} tracksViewChanges={track}>
      {children}
    </Marker>
  );
}

function GooglePolyline({
  coordinates, strokeColor = colors.espresso, strokeWidth = 4,
}: { coordinates?: Coord[]; strokeColor?: string; strokeWidth?: number; [key: string]: any }) {
  if (!coordinates || coordinates.length < 2) return null;
  return <Polyline coordinates={coordinates} strokeColor={strokeColor} strokeWidth={strokeWidth} lineCap="round" lineJoin="round" />;
}

export const SafeMapView = USE_STAND_IN ? StandIn.SafeMapView : GoogleMapView;
export const SafeMarker = USE_STAND_IN ? StandIn.SafeMarker : GoogleMarker;
export const SafePolyline = USE_STAND_IN ? StandIn.SafePolyline : GooglePolyline;
