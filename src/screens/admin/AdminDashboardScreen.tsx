import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Alert,
} from 'react-native';
import { COLORS } from '../../utils/constants';

const MOCK_STATS = {
  totalRides: 1247,
  todayRides: 43,
  activeDrivers: 18,
  totalDrivers: 34,
  todayRevenue: 2840,
  monthRevenue: 67500,
  pendingBookings: 7,
  completedToday: 38,
};

const MOCK_DRIVERS = [
  { id: 'd1', name: 'Kofi Asante', status: 'online', trips: 312, rating: 4.9, vehicle: 'Toyota Corolla' },
  { id: 'd2', name: 'Yaw Boateng', status: 'online', trips: 198, rating: 4.8, vehicle: 'Land Cruiser' },
  { id: 'd3', name: 'Abena Sarpong', status: 'offline', trips: 421, rating: 4.9, vehicle: 'Toyota HiAce' },
  { id: 'd4', name: 'Kwesi Mensah', status: 'on_trip', trips: 145, rating: 4.7, vehicle: 'Ford Ranger' },
];

const MOCK_BOOKINGS = [
  { id: 'b1', rider: 'Ama Owusu', from: 'Accra', to: 'Kumasi', date: 'Today 2PM', status: 'pending', amount: 350 },
  { id: 'b2', rider: 'Kwame Frimpong', from: 'Tema', to: 'Accra', date: 'Today 4PM', status: 'confirmed', amount: 45 },
  { id: 'b3', rider: 'Efua Mensah', from: 'Accra', to: 'Tamale', date: 'Tomorrow 8AM', status: 'pending', amount: 650 },
];

const STATUS_COLORS: Record<string, string> = {
  online: '#4CAF50', offline: '#9E9E9E', on_trip: '#FF9800',
  pending: '#FF9800', confirmed: '#4CAF50', cancelled: '#F44336',
};

export default function AdminDashboardScreen({ navigation }: any) {
  const [activeTab, setActiveTab] = useState<'overview' | 'drivers' | 'bookings'>('overview');

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.back}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Admin Dashboard</Text>
        <View style={{ width: 32 }} />
      </View>

      {/* Tabs */}
      <View style={styles.tabRow}>
        {(['overview', 'drivers', 'bookings'] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}>
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Overview */}
        {activeTab === 'overview' && (
          <View>
            <View style={styles.statsGrid}>
              {[
                { label: 'Today\'s Rides', value: MOCK_STATS.todayRides, icon: '🚗', color: COLORS.primary },
                { label: 'Active Drivers', value: `${MOCK_STATS.activeDrivers}/${MOCK_STATS.totalDrivers}`, icon: '👤', color: '#4CAF50' },
                { label: 'Today Revenue', value: `GH₵${MOCK_STATS.todayRevenue}`, icon: '💰', color: COLORS.secondary },
                { label: 'Pending Bookings', value: MOCK_STATS.pendingBookings, icon: '📋', color: '#FF9800' },
                { label: 'Total Rides', value: MOCK_STATS.totalRides.toLocaleString(), icon: '📊', color: '#9C27B0' },
                { label: 'Month Revenue', value: `GH₵${MOCK_STATS.monthRevenue.toLocaleString()}`, icon: '📈', color: '#2196F3' },
              ].map((stat) => (
                <View key={stat.label} style={[styles.statCard, { borderLeftColor: stat.color }]}>
                  <Text style={styles.statIcon}>{stat.icon}</Text>
                  <Text style={[styles.statValue, { color: stat.color }]}>{stat.value}</Text>
                  <Text style={styles.statLabel}>{stat.label}</Text>
                </View>
              ))}
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Quick Actions</Text>
              {[
                { icon: '📢', label: 'Send Push Notification', action: () => Alert.alert('Send Notification', 'Feature coming soon') },
                { icon: '🎁', label: 'Create Promo Code', action: () => Alert.alert('Promo Code', 'Feature coming soon') },
                { icon: '💸', label: 'Process Driver Payouts', action: () => Alert.alert('Payouts', 'Feature coming soon') },
                { icon: '📊', label: 'Export Reports', action: () => Alert.alert('Reports', 'Feature coming soon') },
              ].map((item) => (
                <TouchableOpacity key={item.label} style={styles.actionRow} onPress={item.action}>
                  <Text style={styles.actionIcon}>{item.icon}</Text>
                  <Text style={styles.actionLabel}>{item.label}</Text>
                  <Text style={styles.actionArrow}>›</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Drivers */}
        {activeTab === 'drivers' && (
          <View>
            <View style={styles.filterRow}>
              <Text style={styles.filterLabel}>All Drivers ({MOCK_DRIVERS.length})</Text>
              <TouchableOpacity style={styles.addBtn} onPress={() => Alert.alert('Add Driver', 'Feature coming soon')}>
                <Text style={styles.addBtnText}>+ Add Driver</Text>
              </TouchableOpacity>
            </View>
            {MOCK_DRIVERS.map((driver) => (
              <View key={driver.id} style={styles.driverCard}>
                <View style={styles.driverAvatar}>
                  <Text style={styles.driverAvatarText}>{driver.name[0]}</Text>
                </View>
                <View style={styles.driverInfo}>
                  <Text style={styles.driverName}>{driver.name}</Text>
                  <Text style={styles.driverVehicle}>{driver.vehicle}</Text>
                  <Text style={styles.driverMeta}>⭐ {driver.rating} · {driver.trips} trips</Text>
                </View>
                <View style={styles.driverRight}>
                  <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[driver.status] + '20' }]}>
                    <Text style={[styles.statusText, { color: STATUS_COLORS[driver.status] }]}>
                      {driver.status.replace('_', ' ')}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => Alert.alert(driver.name, 'Driver management coming soon')}>
                    <Text style={styles.manageBtn}>Manage</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Bookings */}
        {activeTab === 'bookings' && (
          <View>
            <Text style={styles.sectionTitle}>Pending Bookings</Text>
            {MOCK_BOOKINGS.map((booking) => (
              <View key={booking.id} style={styles.bookingCard}>
                <View style={styles.bookingHeader}>
                  <Text style={styles.bookingRider}>{booking.rider}</Text>
                  <Text style={styles.bookingAmount}>GH₵{booking.amount}</Text>
                </View>
                <Text style={styles.bookingRoute}>{booking.from} → {booking.to}</Text>
                <Text style={styles.bookingDate}>📅 {booking.date}</Text>
                <View style={styles.bookingActions}>
                  <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[booking.status] + '20' }]}>
                    <Text style={[styles.statusText, { color: STATUS_COLORS[booking.status] }]}>{booking.status}</Text>
                  </View>
                  {booking.status === 'pending' && (
                    <View style={styles.bookingBtns}>
                      <TouchableOpacity style={styles.approveBtn} onPress={() => Alert.alert('Approved', `Booking for ${booking.rider} approved`)}>
                        <Text style={styles.approveBtnText}>Approve</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.rejectBtn} onPress={() => Alert.alert('Rejected', `Booking for ${booking.rider} rejected`)}>
                        <Text style={styles.rejectBtnText}>Reject</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: COLORS.secondary, paddingHorizontal: 20, paddingTop: 52, paddingBottom: 16,
  },
  back: { fontSize: 24, color: COLORS.primary, fontWeight: '700' },
  title: { fontSize: 18, fontWeight: '800', color: COLORS.white },
  tabRow: { flexDirection: 'row', backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.lightGray },
  tab: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: COLORS.primary },
  tabText: { fontSize: 14, color: COLORS.textLight, fontWeight: '600' },
  tabTextActive: { color: COLORS.primary },
  content: { padding: 16, paddingBottom: 40 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  statCard: {
    width: '47%', backgroundColor: COLORS.white, borderRadius: 14, padding: 14,
    borderLeftWidth: 4, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  statIcon: { fontSize: 22, marginBottom: 8 },
  statValue: { fontSize: 20, fontWeight: '900', marginBottom: 4 },
  statLabel: { fontSize: 11, color: COLORS.textLight },
  card: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 12 },
  actionRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.lightGray },
  actionIcon: { fontSize: 20, marginRight: 12 },
  actionLabel: { flex: 1, fontSize: 14, color: COLORS.text },
  actionArrow: { fontSize: 18, color: COLORS.textLight },
  filterRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  filterLabel: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  addBtn: { backgroundColor: COLORS.primary, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
  addBtnText: { color: COLORS.white, fontWeight: '700', fontSize: 13 },
  driverCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderRadius: 14, padding: 14, marginBottom: 10, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, elevation: 2 },
  driverAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFF3CC', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  driverAvatarText: { fontSize: 18, fontWeight: '800', color: COLORS.primary },
  driverInfo: { flex: 1 },
  driverName: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  driverVehicle: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
  driverMeta: { fontSize: 11, color: COLORS.textLight, marginTop: 2 },
  driverRight: { alignItems: 'flex-end', gap: 6 },
  statusBadge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  statusText: { fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
  manageBtn: { fontSize: 12, color: COLORS.primary, fontWeight: '700' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 12 },
  bookingCard: { backgroundColor: COLORS.white, borderRadius: 14, padding: 16, marginBottom: 10, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, elevation: 2 },
  bookingHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  bookingRider: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  bookingAmount: { fontSize: 16, fontWeight: '900', color: COLORS.primary },
  bookingRoute: { fontSize: 13, color: COLORS.textLight, marginBottom: 4 },
  bookingDate: { fontSize: 12, color: COLORS.textLight, marginBottom: 10 },
  bookingActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bookingBtns: { flexDirection: 'row', gap: 8 },
  approveBtn: { backgroundColor: '#E8F5E9', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8 },
  approveBtnText: { color: '#388E3C', fontWeight: '700', fontSize: 13 },
  rejectBtn: { backgroundColor: '#FFEBEE', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8 },
  rejectBtnText: { color: COLORS.error, fontWeight: '700', fontSize: 13 },
});
