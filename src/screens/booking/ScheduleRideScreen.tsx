import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Alert,
} from 'react-native';
import { COLORS, VEHICLE_TYPES } from '../../utils/constants';

const HOURS = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`);
const DAYS = ['Today', 'Tomorrow', 'In 2 days', 'In 3 days', 'In 4 days', 'In 5 days', 'In 6 days'];

export default function ScheduleRideScreen({ navigation }: any) {
  const [selectedDay, setSelectedDay] = useState(0);
  const [selectedHour, setSelectedHour] = useState('08:00');
  const [vehicleType, setVehicleType] = useState('mabs_go');

  const handleSchedule = () => {
    Alert.alert(
      'Ride Scheduled',
      `Your MABS ride is booked for ${DAYS[selectedDay]} at ${selectedHour}. We'll remind you 30 minutes before.`,
      [{ text: 'OK', onPress: () => navigation.navigate('MainTabs') }],
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.back}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Schedule a Ride</Text>
        <View style={{ width: 32 }} />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>📅 Select Day</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dayScroll}>
          {DAYS.map((d, i) => (
            <TouchableOpacity
              key={i}
              style={[styles.dayChip, selectedDay === i && styles.dayChipActive]}
              onPress={() => setSelectedDay(i)}>
              <Text style={[styles.dayChipText, selectedDay === i && styles.dayChipTextActive]}>{d}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>⏰ Select Time</Text>
        <View style={styles.timeGrid}>
          {HOURS.map((h) => (
            <TouchableOpacity
              key={h}
              style={[styles.timeChip, selectedHour === h && styles.timeChipActive]}
              onPress={() => setSelectedHour(h)}>
              <Text style={[styles.timeChipText, selectedHour === h && styles.timeChipTextActive]}>{h}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>🚗 Vehicle Type</Text>
        <View style={styles.vehicleRow}>
          {VEHICLE_TYPES.map((v) => (
            <TouchableOpacity
              key={v.id}
              style={[styles.vehicleCard, vehicleType === v.id && styles.vehicleCardActive]}
              onPress={() => setVehicleType(v.id)}>
              <Text style={styles.vehicleIcon}>🚗</Text>
              <Text style={[styles.vehicleName, vehicleType === v.id && styles.vehicleNameActive]}>{v.name}</Text>
              <Text style={styles.vehiclePrice}>GH₵{v.baseFare}+</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>Booking Summary</Text>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Day</Text>
          <Text style={styles.summaryValue}>{DAYS[selectedDay]}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Time</Text>
          <Text style={styles.summaryValue}>{selectedHour}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Vehicle</Text>
          <Text style={styles.summaryValue}>{VEHICLE_TYPES.find((v) => v.id === vehicleType)?.name}</Text>
        </View>
      </View>

      <TouchableOpacity style={styles.btn} onPress={handleSchedule}>
        <Text style={styles.btnText}>Confirm Schedule</Text>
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
  card: {
    backgroundColor: COLORS.white, borderRadius: 16, padding: 16,
    margin: 16, marginBottom: 0,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 14 },
  dayScroll: { marginBottom: 4 },
  dayChip: {
    borderWidth: 1.5, borderColor: COLORS.lightGray, borderRadius: 20,
    paddingHorizontal: 16, paddingVertical: 8, marginRight: 8,
  },
  dayChipActive: { borderColor: COLORS.primary, backgroundColor: '#FFF3CC' },
  dayChipText: { fontSize: 13, color: COLORS.textLight, fontWeight: '600' },
  dayChipTextActive: { color: COLORS.primary },
  timeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  timeChip: {
    borderWidth: 1.5, borderColor: COLORS.lightGray, borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 8, minWidth: 70, alignItems: 'center',
  },
  timeChipActive: { borderColor: COLORS.primary, backgroundColor: '#FFF3CC' },
  timeChipText: { fontSize: 13, color: COLORS.textLight, fontWeight: '600' },
  timeChipTextActive: { color: COLORS.primary },
  vehicleRow: { flexDirection: 'row', gap: 10 },
  vehicleCard: { flex: 1, borderRadius: 12, borderWidth: 1.5, borderColor: COLORS.lightGray, padding: 10, alignItems: 'center' },
  vehicleCardActive: { borderColor: COLORS.primary, backgroundColor: '#FFF3CC' },
  vehicleIcon: { fontSize: 24, marginBottom: 4 },
  vehicleName: { fontSize: 11, fontWeight: '700', color: COLORS.textLight },
  vehicleNameActive: { color: COLORS.primary },
  vehiclePrice: { fontSize: 11, color: COLORS.gray, marginTop: 2 },
  summaryCard: {
    backgroundColor: '#FFF3CC', borderRadius: 16, padding: 16,
    margin: 16, marginBottom: 0,
  },
  summaryTitle: { fontSize: 15, fontWeight: '700', color: COLORS.primary, marginBottom: 12 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  summaryLabel: { fontSize: 14, color: COLORS.textLight },
  summaryValue: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  btn: { backgroundColor: COLORS.primary, borderRadius: 12, paddingVertical: 16, alignItems: 'center', margin: 16 },
  btnText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
});
