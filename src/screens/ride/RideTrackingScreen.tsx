import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking, Alert, Platform } from 'react-native';
import { SafeMapView as MapView, SafeMarker as Marker, SafePolyline as Polyline, PROVIDER_GOOGLE } from '../../components/MapViewWrapper';
import { COLORS } from '../../utils/constants';
import { useRideStore } from '../../store/rideStore';
import { cancelRide } from '../../services/api';
import { sendRideNotification } from '../../services/notificationService';

const MAP_PROVIDER = Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined;

const MOCK_DRIVER = {
  id: 'd1', name: 'Kofi Asante', phone: '+233201234567',
  photo: '', rating: 4.8,
  vehicleMake: 'Toyota', vehicleModel: 'Corolla',
  vehicleColor: 'White', plateNumber: 'GR-1234-22',
  latitude: 5.6050, longitude: -0.1870,
};

export default function RideTrackingScreen({ navigation }: any) {
  const { pickup, destination, setDriver, setStatus, status, rideId } = useRideStore();
  const mapRef = useRef<MapView>(null);
  const [driverCoords, setDriverCoords] = useState(MOCK_DRIVER);
  const [phase, setPhase] = useState<'arriving' | 'in_ride' | 'completed'>('arriving');
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    setDriver(MOCK_DRIVER);
    setStatus('driver_arriving');
    sendRideNotification('driver_found');

    const t1 = setTimeout(() => {
      if (!mounted.current) return;
      setPhase('in_ride');
      sendRideNotification('in_ride');
    }, 5000);
    const t2 = setTimeout(() => {
      if (!mounted.current) return;
      setPhase('completed');
      setStatus('completed');
      sendRideNotification('completed');
    }, 15000);

    return () => {
      mounted.current = false;
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  const handleCancel = () => {
    Alert.alert('Cancel Ride', 'Are you sure you want to cancel?', [
      { text: 'No' },
      {
        text: 'Yes, Cancel', style: 'destructive', onPress: async () => {
          if (rideId) await cancelRide(rideId).catch(() => {});
          setStatus('cancelled');
          navigation.navigate('MainTabs');
        },
      },
    ]);
  };

  const callDriver = () => Linking.openURL(`tel:${MOCK_DRIVER.phone}`);

  if (phase === 'completed') {
    return (
      <View style={styles.completedContainer}>
        <Text style={styles.completedIcon}>🎉</Text>
        <Text style={styles.completedTitle}>Ride Complete!</Text>
        <Text style={styles.completedSub}>Thanks for riding with MABS</Text>
        <View style={styles.ratingRow}>
          {[1, 2, 3, 4, 5].map((s) => (
            <TouchableOpacity key={s}><Text style={styles.star}>⭐</Text></TouchableOpacity>
          ))}
        </View>
        <TouchableOpacity style={styles.doneBtn} onPress={() => { useRideStore.getState().resetRide(); navigation.navigate('Rating'); }}>
          <Text style={styles.doneBtnText}>Done</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        provider={MAP_PROVIDER}
        style={styles.map}
        initialRegion={pickup
          ? { ...pickup, latitudeDelta: 0.03, longitudeDelta: 0.03 }
          : { latitude: 5.6037, longitude: -0.1870, latitudeDelta: 0.03, longitudeDelta: 0.03 }
        }
        showsUserLocation>
        {pickup && <Marker coordinate={pickup} pinColor={COLORS.primary} title="Pickup" />}
        {destination && <Marker coordinate={destination} pinColor={COLORS.secondary} title="Destination" />}
        <Marker coordinate={{ latitude: driverCoords.latitude, longitude: driverCoords.longitude }} title={MOCK_DRIVER.name}>
          <View style={styles.driverMarker}><Text style={{ fontSize: 22 }}>🚗</Text></View>
        </Marker>
        {pickup && destination && (
          <Polyline
            coordinates={[pickup, destination]}
            strokeColor={COLORS.primary} strokeWidth={3} lineDashPattern={[8, 4]}
          />
        )}
      </MapView>

      <View style={styles.sheet}>
        <View style={styles.handle} />
        <View style={styles.statusBadge}>
          <Text style={styles.statusText}>
            {phase === 'arriving' ? '🚗 Driver is on the way' : '🛣️ You are on your way'}
          </Text>
        </View>

        <View style={styles.driverCard}>
          <View style={styles.driverAvatar}><Text style={{ fontSize: 28 }}>👤</Text></View>
          <View style={styles.driverInfo}>
            <Text style={styles.driverName}>{MOCK_DRIVER.name}</Text>
            <Text style={styles.driverVehicle}>
              {MOCK_DRIVER.vehicleColor} {MOCK_DRIVER.vehicleMake} {MOCK_DRIVER.vehicleModel}
            </Text>
            <Text style={styles.driverPlate}>{MOCK_DRIVER.plateNumber}</Text>
          </View>
          <View style={styles.driverActions}>
            <TouchableOpacity style={styles.actionBtn} onPress={callDriver}>
              <Text style={styles.actionIcon}>📞</Text>
            </TouchableOpacity>
            <View style={styles.ratingPill}>
              <Text style={styles.ratingText}>⭐ {MOCK_DRIVER.rating}</Text>
            </View>
          </View>
        </View>

        {phase === 'arriving' && (
          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel}>
              <Text style={styles.cancelBtnText}>Cancel Ride</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.chatBtn} onPress={() => navigation.navigate('Chat')}>
              <Text style={styles.chatBtnText}>💬 Chat</Text>
            </TouchableOpacity>
          </View>
        )}
        <TouchableOpacity style={styles.sosBtn} onPress={() => navigation.navigate('SOS')}>
          <Text style={styles.sosBtnText}>🚨 SOS</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  driverMarker: {
    backgroundColor: COLORS.white, borderRadius: 24,
    padding: 4, borderWidth: 2, borderColor: COLORS.primary,
  },
  sheet: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: COLORS.white, borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 20, paddingBottom: 36,
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 12, elevation: 10,
  },
  handle: { width: 40, height: 4, backgroundColor: COLORS.lightGray, borderRadius: 2, alignSelf: 'center', marginBottom: 16 },
  statusBadge: {
    backgroundColor: '#FFF3CC', borderRadius: 10,
    paddingVertical: 10, paddingHorizontal: 16, marginBottom: 16, alignItems: 'center',
  },
  statusText: { fontSize: 15, fontWeight: '700', color: COLORS.primary },
  driverCard: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  driverAvatar: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: COLORS.lightGray, justifyContent: 'center', alignItems: 'center',
  },
  driverInfo: { flex: 1 },
  driverName: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  driverVehicle: { fontSize: 13, color: COLORS.textLight, marginTop: 2 },
  driverPlate: { fontSize: 13, fontWeight: '700', color: COLORS.primary, marginTop: 2 },
  driverActions: { alignItems: 'center', gap: 8 },
  actionBtn: {
    backgroundColor: '#FFF3CC', width: 44, height: 44,
    borderRadius: 22, justifyContent: 'center', alignItems: 'center',
  },
  actionIcon: { fontSize: 20 },
  ratingPill: { backgroundColor: COLORS.lightGray, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 4 },
  ratingText: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  cancelBtn: {
    flex: 1, borderWidth: 1.5, borderColor: COLORS.error, borderRadius: 12,
    paddingVertical: 14, alignItems: 'center',
  },
  cancelBtnText: { color: COLORS.error, fontSize: 15, fontWeight: '700' },
  actionRow: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  chatBtn: {
    flex: 1, backgroundColor: '#FFF3CC', borderRadius: 12,
    paddingVertical: 14, alignItems: 'center', borderWidth: 1.5, borderColor: COLORS.primary,
  },
  chatBtnText: { color: COLORS.primary, fontSize: 15, fontWeight: '700' },
  sosBtn: {
    backgroundColor: '#FFEBEE', borderRadius: 12,
    paddingVertical: 12, alignItems: 'center', borderWidth: 1.5, borderColor: COLORS.error,
  },
  sosBtnText: { color: COLORS.error, fontSize: 14, fontWeight: '700' },
  completedContainer: { flex: 1, backgroundColor: COLORS.white, justifyContent: 'center', alignItems: 'center', padding: 32 },
  completedIcon: { fontSize: 64, marginBottom: 16 },
  completedTitle: { fontSize: 28, fontWeight: '800', color: COLORS.text, marginBottom: 8 },
  completedSub: { fontSize: 15, color: COLORS.textLight, marginBottom: 24 },
  ratingRow: { flexDirection: 'row', gap: 8, marginBottom: 32 },
  star: { fontSize: 32 },
  doneBtn: { backgroundColor: COLORS.primary, borderRadius: 12, paddingVertical: 16, paddingHorizontal: 48 },
  doneBtnText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
});
