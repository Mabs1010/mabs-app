import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { COLORS } from '../../utils/constants';
import { useRideStore } from '../../store/rideStore';

export default function HireSuccessScreen({ navigation }: any) {
  const { hireBooking, resetRide } = useRideStore();

  return (
    <View style={styles.container}>
      <View style={styles.iconCircle}>
        <Text style={styles.icon}>✅</Text>
      </View>
      <Text style={styles.title}>Booking Confirmed!</Text>
      <Text style={styles.sub}>Your MABS vehicle has been booked. A driver will be assigned shortly.</Text>

      <View style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.label}>From</Text>
          <Text style={styles.value}>{hireBooking?.pickup.address}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>To</Text>
          <Text style={styles.value}>{hireBooking?.destination.address}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Date</Text>
          <Text style={styles.value}>{hireBooking?.startDate} at {hireBooking?.startTime}</Text>
        </View>
        {hireBooking?.tripMode === 'long' && (
          <View style={styles.row}>
            <Text style={styles.label}>Duration</Text>
            <Text style={styles.value}>{hireBooking.days} {hireBooking.days === 1 ? 'day' : 'days'}</Text>
          </View>
        )}
        <View style={[styles.row, styles.totalRow]}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>
            GH₵{Math.max(0, (hireBooking?.estimatedPrice ?? 0) - (hireBooking?.promoDiscount ?? 0)).toFixed(0)}
          </Text>
        </View>
      </View>

      <Text style={styles.hint}>📱 You'll receive an SMS confirmation and driver details soon.</Text>

      <TouchableOpacity
        style={styles.btn}
        onPress={() => { resetRide(); navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] }); }}>
        <Text style={styles.btnText}>Back to Home</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.historyBtn}
        onPress={() => { resetRide(); navigation.navigate('MainTabs'); }}>
        <Text style={styles.historyBtnText}>View My Bookings</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.white, padding: 24, justifyContent: 'center', alignItems: 'center' },
  iconCircle: {
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: '#FFF3CC', justifyContent: 'center', alignItems: 'center', marginBottom: 20,
  },
  icon: { fontSize: 52 },
  title: { fontSize: 26, fontWeight: '900', color: COLORS.text, marginBottom: 10, textAlign: 'center' },
  sub: { fontSize: 14, color: COLORS.textLight, textAlign: 'center', lineHeight: 22, marginBottom: 28, paddingHorizontal: 20 },
  card: {
    backgroundColor: COLORS.background, borderRadius: 16, padding: 16,
    width: '100%', marginBottom: 20,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  label: { fontSize: 13, color: COLORS.textLight },
  value: { fontSize: 13, fontWeight: '600', color: COLORS.text, flex: 1, textAlign: 'right' },
  totalRow: { borderTopWidth: 1, borderTopColor: COLORS.lightGray, paddingTop: 10, marginTop: 4 },
  totalLabel: { fontSize: 15, fontWeight: '700', color: COLORS.primary },
  totalValue: { fontSize: 20, fontWeight: '900', color: COLORS.primary },
  hint: { fontSize: 13, color: COLORS.textLight, textAlign: 'center', marginBottom: 28, paddingHorizontal: 20 },
  btn: {
    backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 16,
    paddingHorizontal: 48, marginBottom: 12,
  },
  btnText: { color: COLORS.white, fontSize: 16, fontWeight: '800' },
  historyBtn: { paddingVertical: 12 },
  historyBtnText: { color: COLORS.primary, fontWeight: '700', fontSize: 14 },
});
