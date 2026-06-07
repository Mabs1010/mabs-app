import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Linking } from 'react-native';
import { SafeMapView, SafeMarker } from '../../components/MapViewWrapper';
import { COLORS } from '../../utils/constants';

export default function DriverTripScreen({ route, navigation }: any) {
  const { request } = route.params ?? {};
  const [phase, setPhase] = useState<'going_to_pickup' | 'arrived' | 'in_trip' | 'completed'>('going_to_pickup');

  const handleNextPhase = () => {
    if (phase === 'going_to_pickup') setPhase('arrived');
    else if (phase === 'arrived') setPhase('in_trip');
    else if (phase === 'in_trip') {
      setPhase('completed');
      Alert.alert('Trip Complete!', `GH₵${request?.price ?? 0} earned`, [
        { text: 'Done', onPress: () => navigation.navigate('DriverHome') },
      ]);
    }
  };

  const phaseConfig = {
    going_to_pickup: { label: 'Navigate to Pickup', btn: 'I\'ve Arrived', color: COLORS.primary },
    arrived: { label: 'Waiting for Rider', btn: 'Start Trip', color: '#FF9800' },
    in_trip: { label: 'Trip in Progress', btn: 'Complete Trip', color: '#4CAF50' },
    completed: { label: 'Trip Complete!', btn: '', color: '#4CAF50' },
  };

  const config = phaseConfig[phase];

  return (
    <View style={styles.container}>
      <SafeMapView style={styles.map} />

      <View style={styles.sheet}>
        <View style={styles.handle} />

        <View style={[styles.statusBadge, { backgroundColor: config.color + '20' }]}>
          <Text style={[styles.statusText, { color: config.color }]}>{config.label}</Text>
        </View>

        {/* Rider info */}
        <View style={styles.riderCard}>
          <View style={styles.riderAvatar}>
            <Text style={styles.riderAvatarText}>{request?.riderName?.[0] ?? 'R'}</Text>
          </View>
          <View style={styles.riderInfo}>
            <Text style={styles.riderName}>{request?.riderName ?? 'Rider'}</Text>
            <View style={styles.routeRow}>
              <View style={[styles.dot, { backgroundColor: COLORS.primary }]} />
              <Text style={styles.routeText} numberOfLines={1}>{request?.pickup ?? 'Pickup'}</Text>
            </View>
            <View style={styles.routeRow}>
              <View style={[styles.dot, { backgroundColor: COLORS.secondary }]} />
              <Text style={styles.routeText} numberOfLines={1}>{request?.destination ?? 'Destination'}</Text>
            </View>
          </View>
          <View style={styles.priceTag}>
            <Text style={styles.priceText}>GH₵{request?.price ?? 0}</Text>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.callBtn}
            onPress={() => Linking.openURL(`tel:${request?.phone ?? ''}`)}>
            <Text style={styles.callBtnText}>📞 Call</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.chatBtn}
            onPress={() => navigation.navigate('Chat')}>
            <Text style={styles.chatBtnText}>💬 Chat</Text>
          </TouchableOpacity>
        </View>

        {phase !== 'completed' && (
          <TouchableOpacity
            style={[styles.mainBtn, { backgroundColor: config.color }]}
            onPress={handleNextPhase}>
            <Text style={styles.mainBtnText}>{config.btn}</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.cancelBtn}
          onPress={() => Alert.alert('Cancel Trip', 'Are you sure?', [
            { text: 'No' },
            { text: 'Yes', style: 'destructive', onPress: () => navigation.navigate('DriverHome') },
          ])}>
          <Text style={styles.cancelBtnText}>Cancel Trip</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  sheet: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: COLORS.white, borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 20, paddingBottom: 36,
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 12, elevation: 10,
  },
  handle: { width: 40, height: 4, backgroundColor: COLORS.lightGray, borderRadius: 2, alignSelf: 'center', marginBottom: 16 },
  statusBadge: { borderRadius: 10, paddingVertical: 10, paddingHorizontal: 16, marginBottom: 16, alignItems: 'center' },
  statusText: { fontSize: 15, fontWeight: '700' },
  riderCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 16 },
  riderAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#FFF3CC', justifyContent: 'center', alignItems: 'center' },
  riderAvatarText: { fontSize: 20, fontWeight: '800', color: COLORS.primary },
  riderInfo: { flex: 1, gap: 4 },
  riderName: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  routeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  routeText: { fontSize: 12, color: COLORS.textLight, flex: 1 },
  priceTag: { backgroundColor: '#FFF3CC', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  priceText: { fontSize: 16, fontWeight: '900', color: COLORS.primary },
  actionRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  callBtn: { flex: 1, backgroundColor: '#E8F5E9', borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  callBtnText: { color: '#388E3C', fontWeight: '700', fontSize: 14 },
  chatBtn: { flex: 1, backgroundColor: '#FFF3CC', borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  chatBtnText: { color: COLORS.primary, fontWeight: '700', fontSize: 14 },
  mainBtn: { borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginBottom: 10 },
  mainBtnText: { color: COLORS.white, fontSize: 16, fontWeight: '800' },
  cancelBtn: { paddingVertical: 10, alignItems: 'center' },
  cancelBtnText: { color: COLORS.error, fontSize: 14, fontWeight: '600' },
});
