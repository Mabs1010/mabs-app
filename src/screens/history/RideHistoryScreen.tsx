import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList,
  TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { COLORS } from '../../utils/constants';
import { getRideHistory } from '../../services/api';

const MOCK_HISTORY = [
  { id: 'r1', date: 'Today, 9:14 AM', from: 'East Legon', to: 'Accra Mall', price: 28, status: 'completed', vehicleType: 'MABS Go' },
  { id: 'r2', date: 'Yesterday, 6:30 PM', from: 'Airport City', to: 'Cantonments', price: 35, status: 'completed', vehicleType: 'MABS Comfort' },
  { id: 'r3', date: 'Mon, 8:00 AM', from: 'Tema', to: 'Accra Central', price: 55, status: 'completed', vehicleType: 'MABS Go' },
  { id: 'r4', date: 'Sun, 3:45 PM', from: 'Osu', to: 'Labadi Beach', price: 18, status: 'cancelled', vehicleType: 'MABS Go' },
];

export default function RideHistoryScreen({ navigation }: any) {
  const [rides, setRides] = useState(MOCK_HISTORY);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    getRideHistory()
      .then((res) => setRides(res.data.rides || MOCK_HISTORY))
      .catch(() => setRides(MOCK_HISTORY))
      .finally(() => setLoading(false));
  }, []);

  const renderItem = ({ item }: any) => (
    <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('BookRide', { rebook: item })}>
      <View style={styles.cardTop}>
        <View style={styles.routeCol}>
          <View style={styles.routeRow}>
            <View style={[styles.dot, { backgroundColor: COLORS.primary }]} />
            <Text style={styles.routeText} numberOfLines={1}>{item.from}</Text>
          </View>
          <View style={styles.routeLine} />
          <View style={styles.routeRow}>
            <View style={[styles.dot, { backgroundColor: COLORS.secondary }]} />
            <Text style={styles.routeText} numberOfLines={1}>{item.to}</Text>
          </View>
        </View>
        <View style={styles.priceCol}>
          <Text style={styles.price}>GH₵{item.price}</Text>
          <View style={[styles.statusBadge, item.status === 'cancelled' && styles.statusBadgeCancelled]}>
            <Text style={[styles.statusText, item.status === 'cancelled' && styles.statusTextCancelled]}>
              {item.status}
            </Text>
          </View>
        </View>
      </View>
      <View style={styles.cardBottom}>
        <Text style={styles.meta}>{item.date} · {item.vehicleType}</Text>
        <TouchableOpacity style={styles.rebookBtn} onPress={() => navigation.navigate('BookRide', { rebook: item })}>
          <Text style={styles.rebookText}>Rebook</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.back}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Ride History</Text>
        <View style={{ width: 32 }} />
      </View>
      {loading ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={rides}
          keyExtractor={(i) => i.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.empty}>No rides yet</Text>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: COLORS.white, paddingHorizontal: 20, paddingTop: 52, paddingBottom: 16,
    borderBottomWidth: 1, borderBottomColor: COLORS.lightGray,
  },
  back: { fontSize: 24, color: COLORS.primary, fontWeight: '700' },
  title: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  list: { padding: 16 },
  card: {
    backgroundColor: COLORS.white, borderRadius: 16, padding: 16,
    marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  cardTop: { flexDirection: 'row', marginBottom: 12 },
  routeCol: { flex: 1 },
  routeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  routeText: { fontSize: 14, fontWeight: '600', color: COLORS.text, flex: 1 },
  routeLine: { width: 2, height: 14, backgroundColor: COLORS.lightGray, marginLeft: 4, marginVertical: 2 },
  priceCol: { alignItems: 'flex-end', gap: 6 },
  price: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  statusBadge: { backgroundColor: '#E8F5E9', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  statusBadgeCancelled: { backgroundColor: '#FFEBEE' },
  statusText: { fontSize: 11, fontWeight: '700', color: '#388E3C', textTransform: 'capitalize' },
  statusTextCancelled: { color: COLORS.error },
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: COLORS.lightGray, paddingTop: 10 },
  meta: { fontSize: 12, color: COLORS.textLight },
  rebookBtn: { backgroundColor: '#FFF3CC', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  rebookText: { color: COLORS.primary, fontWeight: '700', fontSize: 13 },
  empty: { textAlign: 'center', color: COLORS.textLight, marginTop: 60, fontSize: 15 },
});
