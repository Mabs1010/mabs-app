import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Switch, ScrollView, Alert,
} from 'react-native';
import { COLORS } from '../../utils/constants';
import { useAuthStore } from '../../store/authStore';

const MOCK_REQUESTS = [
  {
    id: 'r1', riderName: 'Kwame Mensah', pickup: 'East Legon, Accra',
    destination: 'Accra Mall, Spintex', distance: '8.2 km',
    price: 45, vehicleType: 'Saloon Car', time: '2 min away',
  },
  {
    id: 'r2', riderName: 'Ama Owusu', pickup: 'Osu, Accra',
    destination: 'Kotoka Airport', distance: '12.5 km',
    price: 65, vehicleType: 'SUV', time: '5 min away',
  },
];

export default function DriverHomeScreen({ navigation }: any) {
  const user = useAuthStore((s) => s.user);
  const [isOnline, setIsOnline] = useState(false);
  const [todayEarnings] = useState(320);
  const [todayTrips] = useState(8);
  const [rating] = useState(4.8);

  const handleToggleOnline = (val: boolean) => {
    setIsOnline(val);
    if (val) Alert.alert('You are Online', 'You will now receive ride requests.');
    else Alert.alert('You are Offline', 'You won\'t receive new requests.');
  };

  const handleAccept = (req: typeof MOCK_REQUESTS[0]) => {
    Alert.alert('Ride Accepted', `Heading to pick up ${req.riderName}`, [
      { text: 'OK', onPress: () => navigation.navigate('DriverTrip', { request: req }) },
    ]);
  };

  const handleDecline = (id: string) => {
    Alert.alert('Declined', 'Request declined.');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hi, {user?.name?.split(' ')[0] ?? 'Driver'} 👋</Text>
          <Text style={styles.subGreeting}>Ready to drive?</Text>
        </View>
        <View style={styles.onlineRow}>
          <Text style={[styles.onlineLabel, isOnline && styles.onlineLabelActive]}>
            {isOnline ? 'Online' : 'Offline'}
          </Text>
          <Switch
            value={isOnline}
            onValueChange={handleToggleOnline}
            trackColor={{ false: COLORS.lightGray, true: COLORS.primary }}
            thumbColor={COLORS.white}
          />
        </View>
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>GH₵{todayEarnings}</Text>
          <Text style={styles.statLabel}>Today's Earnings</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{todayTrips}</Text>
          <Text style={styles.statLabel}>Trips Today</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>⭐ {rating}</Text>
          <Text style={styles.statLabel}>Your Rating</Text>
        </View>
      </View>

      {/* Ride requests */}
      {isOnline ? (
        <View>
          <Text style={styles.sectionTitle}>Incoming Requests</Text>
          {MOCK_REQUESTS.map((req) => (
            <View key={req.id} style={styles.requestCard}>
              <View style={styles.requestHeader}>
                <View style={styles.riderAvatar}>
                  <Text style={styles.riderAvatarText}>{req.riderName[0]}</Text>
                </View>
                <View style={styles.riderInfo}>
                  <Text style={styles.riderName}>{req.riderName}</Text>
                  <Text style={styles.riderVehicle}>{req.vehicleType} · {req.time}</Text>
                </View>
                <Text style={styles.requestPrice}>GH₵{req.price}</Text>
              </View>
              <View style={styles.routeBox}>
                <View style={styles.routeRow}>
                  <View style={[styles.dot, { backgroundColor: COLORS.primary }]} />
                  <Text style={styles.routeText} numberOfLines={1}>{req.pickup}</Text>
                </View>
                <View style={styles.routeLine} />
                <View style={styles.routeRow}>
                  <View style={[styles.dot, { backgroundColor: COLORS.secondary }]} />
                  <Text style={styles.routeText} numberOfLines={1}>{req.destination}</Text>
                </View>
              </View>
              <Text style={styles.distance}>📍 {req.distance}</Text>
              <View style={styles.actionRow}>
                <TouchableOpacity style={styles.declineBtn} onPress={() => handleDecline(req.id)}>
                  <Text style={styles.declineBtnText}>Decline</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.acceptBtn} onPress={() => handleAccept(req)}>
                  <Text style={styles.acceptBtnText}>Accept Ride</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.offlineBox}>
          <Text style={styles.offlineIcon}>😴</Text>
          <Text style={styles.offlineTitle}>You're Offline</Text>
          <Text style={styles.offlineSub}>Toggle online above to start receiving ride requests</Text>
        </View>
      )}

      {/* Quick nav */}
      <View style={styles.quickNav}>
        {[
          { icon: '💰', label: 'Earnings', screen: 'DriverEarnings' },
          { icon: '🗺️', label: 'My Trips', screen: 'DriverTrips' },
          { icon: '👤', label: 'Profile', screen: 'Profile' },
          { icon: '⚙️', label: 'Settings', screen: 'Settings' },
        ].map((item) => (
          <TouchableOpacity
            key={item.label}
            style={styles.quickNavItem}
            onPress={() => navigation.navigate(item.screen)}>
            <Text style={styles.quickNavIcon}>{item.icon}</Text>
            <Text style={styles.quickNavLabel}>{item.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingBottom: 40 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: COLORS.primary, paddingHorizontal: 20, paddingTop: 52, paddingBottom: 20,
  },
  greeting: { fontSize: 22, fontWeight: '800', color: COLORS.white },
  subGreeting: { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  onlineRow: { alignItems: 'center', gap: 6 },
  onlineLabel: { fontSize: 12, color: 'rgba(255,255,255,0.7)', fontWeight: '600' },
  onlineLabelActive: { color: '#A5F3A5' },
  statsRow: { flexDirection: 'row', gap: 10, padding: 16 },
  statCard: {
    flex: 1, backgroundColor: COLORS.white, borderRadius: 14, padding: 14, alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  statValue: { fontSize: 18, fontWeight: '900', color: COLORS.primary, marginBottom: 4 },
  statLabel: { fontSize: 10, color: COLORS.textLight, textAlign: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text, paddingHorizontal: 16, marginBottom: 10 },
  requestCard: {
    backgroundColor: COLORS.white, borderRadius: 16, padding: 16,
    marginHorizontal: 16, marginBottom: 14,
    shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 8, elevation: 3,
  },
  requestHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  riderAvatar: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#FFF3CC', justifyContent: 'center', alignItems: 'center',
  },
  riderAvatarText: { fontSize: 18, fontWeight: '800', color: COLORS.primary },
  riderInfo: { flex: 1 },
  riderName: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  riderVehicle: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
  requestPrice: { fontSize: 20, fontWeight: '900', color: COLORS.primary },
  routeBox: {
    backgroundColor: COLORS.background, borderRadius: 10, padding: 12, marginBottom: 10,
  },
  routeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  routeText: { flex: 1, fontSize: 13, fontWeight: '600', color: COLORS.text },
  routeLine: { width: 2, height: 12, backgroundColor: COLORS.lightGray, marginLeft: 4, marginVertical: 2 },
  distance: { fontSize: 12, color: COLORS.textLight, marginBottom: 14 },
  actionRow: { flexDirection: 'row', gap: 10 },
  declineBtn: {
    flex: 1, borderWidth: 1.5, borderColor: COLORS.error,
    borderRadius: 12, paddingVertical: 12, alignItems: 'center',
  },
  declineBtnText: { color: COLORS.error, fontWeight: '700', fontSize: 14 },
  acceptBtn: {
    flex: 2, backgroundColor: COLORS.primary,
    borderRadius: 12, paddingVertical: 12, alignItems: 'center',
  },
  acceptBtnText: { color: COLORS.white, fontWeight: '800', fontSize: 14 },
  offlineBox: { alignItems: 'center', padding: 48 },
  offlineIcon: { fontSize: 56, marginBottom: 16 },
  offlineTitle: { fontSize: 20, fontWeight: '800', color: COLORS.text, marginBottom: 8 },
  offlineSub: { fontSize: 14, color: COLORS.textLight, textAlign: 'center', lineHeight: 22 },
  quickNav: {
    flexDirection: 'row', backgroundColor: COLORS.white,
    marginHorizontal: 16, borderRadius: 16, padding: 16, marginTop: 8,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  quickNavItem: { flex: 1, alignItems: 'center', gap: 6 },
  quickNavIcon: { fontSize: 24 },
  quickNavLabel: { fontSize: 11, color: COLORS.textLight, fontWeight: '600' },
});
