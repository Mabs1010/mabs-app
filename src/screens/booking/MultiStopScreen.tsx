import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  FlatList, TextInput, Alert,
} from 'react-native';
import { COLORS, VEHICLE_TYPES, GHANA_CITIES } from '../../utils/constants';
import { useRideStore } from '../../store/rideStore';

interface Stop {
  id: string;
  address: string;
}

export default function MultiStopScreen({ navigation }: any) {
  const { pickup, selectedVehicleType } = useRideStore();
  const [stops, setStops] = useState<Stop[]>([
    { id: '1', address: '' },
    { id: '2', address: '' },
  ]);

  const vehicle = VEHICLE_TYPES.find((v) => v.id === selectedVehicleType) ?? VEHICLE_TYPES[0];
  const stopFee = 5; // GH₵5 per extra stop
  const extraStops = stops.filter((s) => s.address).length - 1;
  const extraCharge = Math.max(0, extraStops) * stopFee;

  const addStop = () => {
    if (stops.length >= 5) { Alert.alert('Max 5 stops allowed'); return; }
    setStops((prev) => [...prev, { id: Date.now().toString(), address: '' }]);
  };

  const removeStop = (id: string) => {
    if (stops.length <= 2) return;
    setStops((prev) => prev.filter((s) => s.id !== id));
  };

  const updateStop = (id: string, address: string) => {
    setStops((prev) => prev.map((s) => s.id === id ? { ...s, address } : s));
  };

  const handleContinue = () => {
    const filled = stops.filter((s) => s.address.trim());
    if (filled.length < 2) { Alert.alert('Add at least 2 stops'); return; }
    navigation.navigate('BookRide', { multiStops: stops, extraCharge });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.back}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Multi-Stop Ride</Text>
        <View style={{ width: 32 }} />
      </View>

      <FlatList
        data={stops}
        keyExtractor={(s) => s.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View>
            {/* Pickup */}
            <View style={styles.stopRow}>
              <View style={[styles.stopDot, { backgroundColor: COLORS.primary }]} />
              <View style={styles.stopInputBox}>
                <Text style={styles.stopLabel}>Pickup</Text>
                <Text style={styles.stopFixed}>{pickup?.address ?? 'Current Location'}</Text>
              </View>
            </View>
            <View style={styles.stopLine} />
          </View>
        }
        renderItem={({ item, index }) => (
          <View>
            <View style={styles.stopRow}>
              <View style={[
                styles.stopDot,
                { backgroundColor: index === stops.length - 1 ? COLORS.secondary : COLORS.accent },
              ]} />
              <View style={styles.stopInputBox}>
                <Text style={styles.stopLabel}>
                  {index === stops.length - 1 ? 'Final Destination' : `Stop ${index + 1}`}
                </Text>
                <TextInput
                  style={styles.stopInput}
                  placeholder={index === stops.length - 1 ? 'Where are you going?' : 'Add a stop...'}
                  value={item.address}
                  onChangeText={(v) => updateStop(item.id, v)}
                />
              </View>
              {stops.length > 2 && index < stops.length - 1 && (
                <TouchableOpacity style={styles.removeBtn} onPress={() => removeStop(item.id)}>
                  <Text style={styles.removeBtnText}>✕</Text>
                </TouchableOpacity>
              )}
            </View>
            {index < stops.length - 1 && <View style={styles.stopLine} />}
          </View>
        )}
        ListFooterComponent={
          <View>
            <TouchableOpacity style={styles.addStopBtn} onPress={addStop}>
              <Text style={styles.addStopIcon}>+</Text>
              <Text style={styles.addStopText}>Add another stop</Text>
            </TouchableOpacity>

            {extraCharge > 0 && (
              <View style={styles.feeNote}>
                <Text style={styles.feeNoteText}>
                  +GH₵{extraCharge} for {extraStops} extra {extraStops === 1 ? 'stop' : 'stops'}
                </Text>
              </View>
            )}

            <View style={styles.infoCard}>
              <Text style={styles.infoIcon}>{vehicle.icon}</Text>
              <View>
                <Text style={styles.infoVehicle}>{vehicle.name}</Text>
                <Text style={styles.infoSub}>GH₵{vehicle.baseFare} base + GH₵5 per extra stop</Text>
              </View>
            </View>

            <TouchableOpacity style={styles.btn} onPress={handleContinue}>
              <Text style={styles.btnText}>Continue</Text>
            </TouchableOpacity>
          </View>
        }
      />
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
  stopRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stopDot: { width: 14, height: 14, borderRadius: 7, marginTop: 4 },
  stopLine: { width: 2, height: 24, backgroundColor: COLORS.lightGray, marginLeft: 6, marginVertical: 2 },
  stopInputBox: {
    flex: 1, backgroundColor: COLORS.white, borderRadius: 12,
    padding: 12, borderWidth: 1, borderColor: COLORS.lightGray,
  },
  stopLabel: { fontSize: 11, color: COLORS.textLight, marginBottom: 4 },
  stopFixed: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  stopInput: { fontSize: 14, color: COLORS.text, padding: 0 },
  removeBtn: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: '#FFEBEE', justifyContent: 'center', alignItems: 'center',
  },
  removeBtnText: { color: COLORS.error, fontSize: 14, fontWeight: '700' },
  addStopBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: COLORS.white, borderRadius: 12, padding: 14,
    borderWidth: 1.5, borderColor: COLORS.primary, borderStyle: 'dashed',
    marginTop: 12, marginBottom: 16,
  },
  addStopIcon: { fontSize: 20, color: COLORS.primary, fontWeight: '700' },
  addStopText: { color: COLORS.primary, fontWeight: '700', fontSize: 14 },
  feeNote: {
    backgroundColor: '#FFF8E1', borderRadius: 10, padding: 10, marginBottom: 12,
  },
  feeNoteText: { color: '#F57F17', fontWeight: '600', fontSize: 13 },
  infoCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#FFF3CC', borderRadius: 12, padding: 14, marginBottom: 20,
  },
  infoIcon: { fontSize: 28 },
  infoVehicle: { fontSize: 14, fontWeight: '700', color: COLORS.primary },
  infoSub: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
  btn: {
    backgroundColor: COLORS.primary, borderRadius: 14,
    paddingVertical: 16, alignItems: 'center',
  },
  btnText: { color: COLORS.white, fontSize: 16, fontWeight: '800' },
});
