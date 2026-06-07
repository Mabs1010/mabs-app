import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS } from '../utils/constants';

// Map placeholder for Expo Go
// Real maps work in production EAS build with react-native-maps

export const PROVIDER_GOOGLE = null;

export function SafeMapView({ style, children }: { style?: any; children?: React.ReactNode; [key: string]: any }) {
  return (
    <View style={[style, styles.placeholder]}>
      <Text style={styles.icon}>🗺️</Text>
      <Text style={styles.title}>Live Map</Text>
      <Text style={styles.sub}>Full map available in production build</Text>
      {/* Render markers as list items in Expo Go */}
      <View style={styles.childrenArea}>{children}</View>
    </View>
  );
}

export function SafeMarker({ title, children }: { title?: string; children?: React.ReactNode; [key: string]: any }) {
  if (!title && !children) return null;
  return (
    <View style={styles.markerItem}>
      <Text style={styles.markerText}>📍 {title}</Text>
    </View>
  );
}

export function SafePolyline(_props: any) {
  return null;
}

const styles = StyleSheet.create({
  placeholder: {
    backgroundColor: '#E8E0F0',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 200,
  },
  icon: { fontSize: 52, marginBottom: 8 },
  title: { fontSize: 16, fontWeight: '800', color: COLORS.primary },
  sub: { fontSize: 11, color: COLORS.textLight, marginTop: 4, textAlign: 'center', paddingHorizontal: 20 },
  childrenArea: { marginTop: 8, alignItems: 'center' },
  markerItem: { paddingVertical: 2 },
  markerText: { fontSize: 12, color: COLORS.text },
});
