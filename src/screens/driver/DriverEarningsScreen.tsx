import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { COLORS } from '../../utils/constants';

const MOCK_EARNINGS = [
  { id: 'e1', date: 'Today', trips: 8, gross: 420, commission: 84, net: 336 },
  { id: 'e2', date: 'Yesterday', trips: 6, gross: 310, commission: 62, net: 248 },
  { id: 'e3', date: 'Mon', trips: 10, gross: 530, commission: 106, net: 424 },
  { id: 'e4', date: 'Sun', trips: 5, gross: 260, commission: 52, net: 208 },
  { id: 'e5', date: 'Sat', trips: 12, gross: 640, commission: 128, net: 512 },
];

const PERIODS = ['This Week', 'This Month', 'All Time'];

export default function DriverEarningsScreen({ navigation }: any) {
  const [period, setPeriod] = useState('This Week');

  const totalNet = MOCK_EARNINGS.reduce((s, e) => s + e.net, 0);
  const totalTrips = MOCK_EARNINGS.reduce((s, e) => s + e.trips, 0);
  const totalGross = MOCK_EARNINGS.reduce((s, e) => s + e.gross, 0);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.back}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>My Earnings</Text>
        <View style={{ width: 32 }} />
      </View>

      {/* Period selector */}
      <View style={styles.periodRow}>
        {PERIODS.map((p) => (
          <TouchableOpacity
            key={p}
            style={[styles.periodBtn, period === p && styles.periodBtnActive]}
            onPress={() => setPeriod(p)}>
            <Text style={[styles.periodText, period === p && styles.periodTextActive]}>{p}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Summary cards */}
      <View style={styles.summaryRow}>
        <View style={[styles.summaryCard, { backgroundColor: COLORS.primary }]}>
          <Text style={styles.summaryValue}>GH₵{totalNet}</Text>
          <Text style={styles.summaryLabel}>Net Earnings</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={[styles.summaryValue, { color: COLORS.primary }]}>{totalTrips}</Text>
          <Text style={styles.summaryLabel}>Total Trips</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={[styles.summaryValue, { color: COLORS.primary }]}>GH₵{totalGross}</Text>
          <Text style={styles.summaryLabel}>Gross</Text>
        </View>
      </View>

      {/* Commission note */}
      <View style={styles.commissionNote}>
        <Text style={styles.commissionText}>
          💡 MABS commission: 20% per trip. You keep 80%.
        </Text>
      </View>

      {/* Daily breakdown */}
      <Text style={styles.sectionTitle}>Daily Breakdown</Text>
      {MOCK_EARNINGS.map((e) => (
        <View key={e.id} style={styles.earningRow}>
          <View style={styles.earningLeft}>
            <Text style={styles.earningDate}>{e.date}</Text>
            <Text style={styles.earningTrips}>{e.trips} trips</Text>
          </View>
          <View style={styles.earningRight}>
            <Text style={styles.earningNet}>GH₵{e.net}</Text>
            <Text style={styles.earningGross}>Gross: GH₵{e.gross}</Text>
          </View>
        </View>
      ))}

      {/* Payout button */}
      <TouchableOpacity style={styles.payoutBtn}>
        <Text style={styles.payoutBtnText}>Request Payout — GH₵{totalNet}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingBottom: 40 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: COLORS.white, paddingHorizontal: 20, paddingTop: 52, paddingBottom: 16,
    borderBottomWidth: 1, borderBottomColor: COLORS.lightGray,
  },
  back: { fontSize: 24, color: COLORS.primary, fontWeight: '700' },
  title: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  periodRow: { flexDirection: 'row', padding: 16, gap: 8 },
  periodBtn: {
    flex: 1, paddingVertical: 10, borderRadius: 10,
    borderWidth: 1.5, borderColor: COLORS.lightGray, alignItems: 'center',
  },
  periodBtnActive: { borderColor: COLORS.primary, backgroundColor: '#FFF3CC' },
  periodText: { fontSize: 12, color: COLORS.textLight, fontWeight: '600' },
  periodTextActive: { color: COLORS.primary },
  summaryRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginBottom: 14 },
  summaryCard: {
    flex: 1, borderRadius: 14, padding: 14, alignItems: 'center',
    backgroundColor: COLORS.white,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  summaryValue: { fontSize: 18, fontWeight: '900', color: COLORS.white, marginBottom: 4 },
  summaryLabel: { fontSize: 10, color: COLORS.textLight, textAlign: 'center' },
  commissionNote: {
    backgroundColor: '#FFF8E1', borderRadius: 10, padding: 12,
    marginHorizontal: 16, marginBottom: 16,
  },
  commissionText: { fontSize: 12, color: '#F57F17' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, paddingHorizontal: 16, marginBottom: 10 },
  earningRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: COLORS.white, borderRadius: 12, padding: 16,
    marginHorizontal: 16, marginBottom: 10,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1,
  },
  earningLeft: {},
  earningDate: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  earningTrips: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
  earningRight: { alignItems: 'flex-end' },
  earningNet: { fontSize: 18, fontWeight: '900', color: COLORS.primary },
  earningGross: { fontSize: 11, color: COLORS.textLight, marginTop: 2 },
  payoutBtn: {
    backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 16,
    alignItems: 'center', marginHorizontal: 16, marginTop: 8,
  },
  payoutBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '800' },
});
