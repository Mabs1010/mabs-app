import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { SafeMapView, SafeMarker } from '../../components/MapViewWrapper';
import { COLORS, VEHICLE_TYPES } from '../../utils/constants';
import { useRideStore } from '../../store/rideStore';
import { useAuthStore } from '../../store/authStore';
import { requestLocationPermission, getCurrentLocation } from '../../services/locationService';
import { getNearbyDrivers } from '../../services/api';

export default function HomeScreen({ navigation }: any) {
  const mounted = useRef(true);
  const [region, setRegion] = useState({
    latitude: 5.6037, longitude: -0.1870,
    latitudeDelta: 0.05, longitudeDelta: 0.05,
  });

  const { pickup, setPickup, nearbyDrivers, setNearbyDrivers, selectedVehicleType, setVehicleType } = useRideStore();
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    mounted.current = true;
    initLocation();
    return () => { mounted.current = false; };
  }, []);

  const initLocation = async () => {
    const granted = await requestLocationPermission();
    if (!granted) {
      Alert.alert('Location Required', 'MABS needs your location to find nearby drivers.');
      return;
    }
    try {
      const coords = await getCurrentLocation();
      if (!mounted.current) return;
      setRegion({ ...coords, latitudeDelta: 0.01, longitudeDelta: 0.01 });
      setPickup({ ...coords, address: 'Current Location' });
      fetchNearbyDrivers(coords.latitude, coords.longitude);
    } catch { }
  };

  const fetchNearbyDrivers = async (lat: number, lng: number) => {
    try {
      const res = await getNearbyDrivers(lat, lng, selectedVehicleType);
      if (!mounted.current) return;
      setNearbyDrivers(res.data?.drivers ?? []);
    } catch { }
  };

  return (
    <View style={styles.container}>
      <SafeMapView style={styles.map} region={region} showsUserLocation>
        {nearbyDrivers.map((driver) => (
          <SafeMarker key={driver.id} coordinate={{ latitude: driver.latitude, longitude: driver.longitude }} title={driver.name} />
        ))}
      </SafeMapView>

      <View style={styles.topBar}>
        <TouchableOpacity style={styles.menuBtn} onPress={() => navigation.navigate('Profile')}>
          <Text style={styles.menuIcon}>☰</Text>
        </TouchableOpacity>
        <View style={styles.greetingBox}>
          <Text style={styles.greeting}>Hi, {user?.name?.split(' ')[0] ?? 'Rider'} 👋</Text>
        </View>
        <TouchableOpacity style={styles.notifBtn} onPress={() => navigation.navigate('Notifications')}>
          <Text style={styles.notifIcon}>🔔</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.profileBtn} onPress={() => navigation.navigate('Profile')}>
          <Text style={styles.profileInitial}>{user?.name?.[0] ?? '?'}</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.locBtn} onPress={initLocation}>
        <Text style={styles.locBtnIcon}>📍</Text>
      </TouchableOpacity>

      <View style={styles.bottomSheet}>
        <View style={styles.handle} />
        <Text style={styles.whereLabel}>Where to?</Text>

        <TouchableOpacity style={styles.carsBanner} onPress={() => navigation.navigate('AvailableCars')}>
          <View style={styles.carsBannerLeft}>
            <Text style={styles.carsBannerIcon}>🚗</Text>
            <View>
              <Text style={styles.carsBannerTitle}>See Available Cars</Text>
              <Text style={styles.carsBannerSub}>Browse vehicles near you</Text>
            </View>
          </View>
          <Text style={styles.carsBannerArrow}>›</Text>
        </TouchableOpacity>

        <View style={styles.ctaRow}>
          <TouchableOpacity style={styles.ctaCard} onPress={() => navigation.navigate('BookRide')}>
            <Text style={styles.ctaIcon}>⚡</Text>
            <Text style={styles.ctaTitle}>Quick Ride</Text>
            <Text style={styles.ctaSub}>City trips</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.ctaCard, styles.ctaCardHire]} onPress={() => navigation.navigate('Hire')}>
            <Text style={styles.ctaIcon}>🗺️</Text>
            <Text style={[styles.ctaTitle, styles.ctaTitleHire]}>Hire a Vehicle</Text>
            <Text style={[styles.ctaSub, styles.ctaSubHire]}>Intercity & long trips</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.quickActions}>
          <TouchableOpacity style={styles.quickAction} onPress={() => navigation.navigate('ScheduleRide')}>
            <Text style={styles.quickActionIcon}>📅</Text>
            <Text style={styles.quickActionText}>Schedule</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.quickAction} onPress={() => navigation.navigate('MultiStop')}>
            <Text style={styles.quickActionIcon}>📍</Text>
            <Text style={styles.quickActionText}>Multi-Stop</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.quickAction} onPress={() => navigation.navigate('Wallet')}>
            <Text style={styles.quickActionIcon}>💳</Text>
            <Text style={styles.quickActionText}>Wallet</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.quickAction} onPress={() => navigation.navigate('SOS')}>
            <Text style={styles.quickActionIcon}>🚨</Text>
            <Text style={styles.quickActionText}>Safety</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.vehicleRow}>
          {VEHICLE_TYPES.slice(0, 3).map((v) => (
            <TouchableOpacity
              key={v.id}
              style={[styles.vehicleCard, selectedVehicleType === v.id && styles.vehicleCardActive]}
              onPress={() => { setVehicleType(v.id); if (pickup) fetchNearbyDrivers(pickup.latitude, pickup.longitude); }}>
              <Text style={styles.vehicleIcon}>{v.icon}</Text>
              <Text style={[styles.vehicleName, selectedVehicleType === v.id && styles.vehicleNameActive]}>{v.name}</Text>
              <Text style={styles.vehiclePrice}>GH₵{v.baseFare}+</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  topBar: { position: 'absolute', top: 52, left: 16, right: 16, flexDirection: 'row', alignItems: 'center', gap: 10 },
  menuBtn: { backgroundColor: COLORS.white, width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 6, elevation: 4 },
  menuIcon: { fontSize: 20, color: COLORS.primary },
  greetingBox: { flex: 1, backgroundColor: COLORS.white, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 10, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
  greeting: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  profileBtn: { backgroundColor: COLORS.primary, width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  profileInitial: { fontSize: 18, fontWeight: '800', color: COLORS.white },
  locBtn: { position: 'absolute', right: 16, bottom: 370, backgroundColor: COLORS.white, width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 6, elevation: 4 },
  locBtnIcon: { fontSize: 22 },
  bottomSheet: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: COLORS.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 36, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 12, elevation: 10 },
  handle: { width: 40, height: 4, backgroundColor: COLORS.lightGray, borderRadius: 2, alignSelf: 'center', marginBottom: 16 },
  whereLabel: { fontSize: 20, fontWeight: '800', color: COLORS.text, marginBottom: 12 },
  carsBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#FFF3CC', borderRadius: 14, padding: 14, marginBottom: 14, borderWidth: 1.5, borderColor: COLORS.primary },
  carsBannerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  carsBannerIcon: { fontSize: 28 },
  carsBannerTitle: { fontSize: 14, fontWeight: '800', color: COLORS.primary },
  carsBannerSub: { fontSize: 11, color: COLORS.textLight, marginTop: 2 },
  carsBannerArrow: { fontSize: 24, color: COLORS.primary, fontWeight: '700' },
  ctaRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  ctaCard: { flex: 1, backgroundColor: COLORS.background, borderRadius: 14, padding: 14, alignItems: 'center', borderWidth: 1.5, borderColor: COLORS.lightGray },
  ctaCardHire: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  ctaIcon: { fontSize: 28, marginBottom: 4 },
  ctaTitle: { fontSize: 13, fontWeight: '800', color: COLORS.text },
  ctaTitleHire: { color: COLORS.white },
  ctaSub: { fontSize: 11, color: COLORS.textLight, marginTop: 2 },
  ctaSubHire: { color: 'rgba(255,255,255,0.8)' },
  quickActions: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  quickAction: { alignItems: 'center', flex: 1 },
  quickActionIcon: { fontSize: 26, marginBottom: 4 },
  quickActionText: { fontSize: 11, color: COLORS.textLight, fontWeight: '600' },
  vehicleRow: { flexDirection: 'row', gap: 10 },
  vehicleCard: { flex: 1, borderRadius: 12, borderWidth: 1.5, borderColor: COLORS.lightGray, padding: 10, alignItems: 'center' },
  vehicleCardActive: { borderColor: COLORS.primary, backgroundColor: '#FFF3CC' },
  vehicleIcon: { fontSize: 22, marginBottom: 4 },
  vehicleName: { fontSize: 11, fontWeight: '700', color: COLORS.textLight },
  vehicleNameActive: { color: COLORS.primary },
  vehiclePrice: { fontSize: 11, color: COLORS.gray, marginTop: 2 },
  notifBtn: { backgroundColor: COLORS.white, width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
  notifIcon: { fontSize: 20 },
});
