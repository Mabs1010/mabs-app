import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, TextInput, FlatList, Alert, Modal,
} from 'react-native';
import { COLORS, VEHICLE_TYPES, GHANA_CITIES, VehicleType } from '../../utils/constants';
import { useRideStore } from '../../store/rideStore';

const TRIP_MODES = [
  { id: 'short', label: 'Short Trip', sub: 'City or same-day', icon: '⚡' },
  { id: 'long', label: 'Long Hire', sub: 'Multi-day across Ghana', icon: '🗺️' },
];

function calcPrice(vehicle: VehicleType, km: number, days: number, mode: 'short' | 'long'): number {
  if (mode === 'long') return vehicle.pricePerDay * days;
  return vehicle.baseFare + vehicle.pricePerKm * km;
}

// Rough distance between Ghana cities in km (simplified)
function estimateKm(from: string, to: string): number {
  const distances: Record<string, Record<string, number>> = {
    Accra: { Kumasi: 250, Tamale: 600, Takoradi: 220, 'Cape Coast': 165, Tema: 30, Koforidua: 80, Ho: 160, Sunyani: 380, Bolgatanga: 820, Wa: 780, Techiman: 340 },
    Kumasi: { Accra: 250, Tamale: 390, Takoradi: 210, 'Cape Coast': 170, Tema: 270, Koforidua: 180, Ho: 310, Sunyani: 130, Bolgatanga: 570, Wa: 530, Techiman: 100 },
    Tamale: { Accra: 600, Kumasi: 390, Bolgatanga: 180, Wa: 230, Sunyani: 320, Techiman: 290 },
    Takoradi: { Accra: 220, Kumasi: 210, 'Cape Coast': 80 },
    'Cape Coast': { Accra: 165, Kumasi: 170, Takoradi: 80 },
    Tema: { Accra: 30, Kumasi: 270 },
  };
  return distances[from]?.[to] ?? distances[to]?.[from] ?? 200;
}

export default function HireScreen({ navigation }: any) {
  const { pickup, setDestination, setVehicleType, setHireBooking, setTripMode } = useRideStore();

  const [tripMode, setLocalTripMode] = useState<'short' | 'long'>('short');
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleType>(VEHICLE_TYPES[0]);
  const [fromCity, setFromCity] = useState(pickup?.address ?? 'Accra');
  const [toCity, setToCity] = useState('');
  const [days, setDays] = useState(1);
  const [passengers, setPassengers] = useState(1);
  const [startDate, setStartDate] = useState('');
  const [startTime, setStartTime] = useState('08:00');
  const [notes, setNotes] = useState('');
  const [cityModal, setCityModal] = useState<'from' | 'to' | null>(null);
  const [citySearch, setCitySearch] = useState('');

  const estimatedKm = estimateKm(fromCity.split(',')[0], toCity.split(',')[0]);
  const estimatedPrice = calcPrice(selectedVehicle, estimatedKm, days, tripMode);

  const filteredCities = GHANA_CITIES.filter((c) =>
    c.name.toLowerCase().includes(citySearch.toLowerCase()) ||
    c.region.toLowerCase().includes(citySearch.toLowerCase())
  );

  const selectCity = (city: typeof GHANA_CITIES[0]) => {
    if (cityModal === 'from') {
      setFromCity(`${city.name}, ${city.region}`);
    } else {
      setToCity(`${city.name}, ${city.region}`);
      setDestination({ latitude: city.lat, longitude: city.lng, address: `${city.name}, ${city.region}` });
    }
    setCityModal(null);
    setCitySearch('');
  };

  const handleConfirm = () => {
    if (!toCity) { Alert.alert('Missing destination', 'Please select where you are going.'); return; }
    if (!startDate) { Alert.alert('Missing date', 'Please enter your travel date.'); return; }
    if (passengers < 1) { Alert.alert('Passengers', 'Please add at least 1 passenger.'); return; }

    const fromCityName = fromCity.split(',')[0]?.trim() ?? 'Accra';
    const toCityName = toCity.split(',')[0]?.trim() ?? '';
    const km = estimateKm(fromCityName, toCityName);
    const price = calcPrice(selectedVehicle, km, days, tripMode);
    const fromCityData = GHANA_CITIES.find((c) => c.name === fromCityName);
    const toCityData = GHANA_CITIES.find((c) => c.name === toCityName);

    setVehicleType(selectedVehicle.id);
    setTripMode(tripMode);
    setHireBooking({
      vehicleTypeId: selectedVehicle.id,
      pickup: {
        latitude: fromCityData?.lat ?? 5.6037,
        longitude: fromCityData?.lng ?? -0.1870,
        address: fromCity,
      },
      destination: {
        latitude: toCityData?.lat ?? 5.6037,
        longitude: toCityData?.lng ?? -0.1870,
        address: toCity,
      },
      tripMode,
      days,
      startDate,
      startTime,
      passengers,
      notes,
      estimatedKm: km,
      estimatedPrice: price,
      promoDiscount: 0,
    });
    navigation.navigate('HireConfirm');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.back}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Book a Vehicle</Text>
        <View style={{ width: 32 }} />
      </View>

      {/* Trip mode toggle */}
      <View style={styles.modeRow}>
        {TRIP_MODES.map((m) => (
          <TouchableOpacity
            key={m.id}
            style={[styles.modeCard, tripMode === m.id && styles.modeCardActive]}
            onPress={() => { setLocalTripMode(m.id as any); setTripMode(m.id as any); }}>
            <Text style={styles.modeIcon}>{m.icon}</Text>
            <Text style={[styles.modeLabel, tripMode === m.id && styles.modeLabelActive]}>{m.label}</Text>
            <Text style={[styles.modeSub, tripMode === m.id && styles.modeSubActive]}>{m.sub}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Route */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>📍 Route</Text>
        <TouchableOpacity style={styles.cityRow} onPress={() => setCityModal('from')}>
          <View style={[styles.cityDot, { backgroundColor: COLORS.primary }]} />
          <View style={styles.cityInfo}>
            <Text style={styles.cityLabel}>From</Text>
            <Text style={styles.cityValue}>{fromCity || 'Select city'}</Text>
          </View>
          <Text style={styles.cityArrow}>›</Text>
        </TouchableOpacity>
        <View style={styles.routeDivider} />
        <TouchableOpacity style={styles.cityRow} onPress={() => setCityModal('to')}>
          <View style={[styles.cityDot, { backgroundColor: COLORS.secondary }]} />
          <View style={styles.cityInfo}>
            <Text style={styles.cityLabel}>To</Text>
            <Text style={[styles.cityValue, !toCity && styles.cityPlaceholder]}>
              {toCity || 'Select destination city'}
            </Text>
          </View>
          <Text style={styles.cityArrow}>›</Text>
        </TouchableOpacity>
        {toCity ? (
          <View style={styles.distanceBadge}>
            <Text style={styles.distanceText}>~{estimatedKm} km</Text>
          </View>
        ) : null}
      </View>

      {/* Date & Time */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>📅 Travel Date & Time</Text>
        <View style={styles.dateRow}>
          <View style={styles.dateField}>
            <Text style={styles.fieldLabel}>Date</Text>
            <TextInput
              style={styles.fieldInput}
              placeholder="DD/MM/YYYY"
              value={startDate}
              onChangeText={setStartDate}
              keyboardType="numeric"
            />
          </View>
          <View style={styles.dateField}>
            <Text style={styles.fieldLabel}>Time</Text>
            <TextInput
              style={styles.fieldInput}
              placeholder="HH:MM"
              value={startTime}
              onChangeText={setStartTime}
            />
          </View>
        </View>

        {tripMode === 'long' && (
          <View style={styles.daysSection}>
            <Text style={styles.fieldLabel}>Number of Days</Text>
            <View style={styles.daysRow}>
              <TouchableOpacity style={styles.dayBtn} onPress={() => setDays(Math.max(1, days - 1))}>
                <Text style={styles.dayBtnText}>−</Text>
              </TouchableOpacity>
              <Text style={styles.daysValue}>{days} {days === 1 ? 'day' : 'days'}</Text>
              <TouchableOpacity style={styles.dayBtn} onPress={() => setDays(days + 1)}>
                <Text style={styles.dayBtnText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      {/* Passengers */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>👥 Passengers</Text>
        <View style={styles.daysRow}>
          <TouchableOpacity style={styles.dayBtn} onPress={() => setPassengers(Math.max(1, passengers - 1))}>
            <Text style={styles.dayBtnText}>−</Text>
          </TouchableOpacity>
          <Text style={styles.daysValue}>{passengers} {passengers === 1 ? 'passenger' : 'passengers'}</Text>
          <TouchableOpacity style={styles.dayBtn} onPress={() => setPassengers(Math.min(selectedVehicle.seats, passengers + 1))}>
            <Text style={styles.dayBtnText}>+</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.seatsHint}>Max {selectedVehicle.seats} seats for selected vehicle</Text>
      </View>

      {/* Vehicle selection */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>🚗 Choose Vehicle</Text>
        {VEHICLE_TYPES.map((v) => (
          <TouchableOpacity
            key={v.id}
            style={[styles.vehicleRow, selectedVehicle.id === v.id && styles.vehicleRowActive]}
            onPress={() => { setSelectedVehicle(v); setVehicleType(v.id); }}>
            <Text style={styles.vehicleIcon}>{v.icon}</Text>
            <View style={styles.vehicleInfo}>
              <Text style={[styles.vehicleName, selectedVehicle.id === v.id && styles.vehicleNameActive]}>
                {v.name}
              </Text>
              <Text style={styles.vehicleDesc}>{v.description}</Text>
              <View style={styles.featureRow}>
                {v.features.map((f) => (
                  <View key={f} style={styles.featureChip}>
                    <Text style={styles.featureText}>{f}</Text>
                  </View>
                ))}
              </View>
            </View>
            <View style={styles.vehiclePrice}>
              <Text style={[styles.vehiclePriceMain, selectedVehicle.id === v.id && styles.vehiclePriceActive]}>
                GH₵{tripMode === 'long' ? v.pricePerDay : v.baseFare}
              </Text>
              <Text style={styles.vehiclePriceSub}>
                {tripMode === 'long' ? '/day' : 'base'}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {/* Notes */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>📝 Special Requests</Text>
        <TextInput
          style={styles.notesInput}
          placeholder="e.g. Need child seat, extra luggage space, airport pickup..."
          multiline
          numberOfLines={3}
          value={notes}
          onChangeText={setNotes}
        />
      </View>

      {/* Price summary */}
      {toCity ? (
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Estimated Cost</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Vehicle</Text>
            <Text style={styles.summaryValue}>{selectedVehicle.name}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Route</Text>
            <Text style={styles.summaryValue}>{fromCity.split(',')[0]} → {toCity.split(',')[0]}</Text>
          </View>
          {tripMode === 'long' && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Duration</Text>
              <Text style={styles.summaryValue}>{days} {days === 1 ? 'day' : 'days'}</Text>
            </View>
          )}
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Distance</Text>
            <Text style={styles.summaryValue}>~{estimatedKm} km</Text>
          </View>
          <View style={[styles.summaryRow, styles.summaryTotal]}>
            <Text style={styles.summaryTotalLabel}>Total Estimate</Text>
            <Text style={styles.summaryTotalValue}>GH₵{estimatedPrice.toFixed(0)}</Text>
          </View>
          <Text style={styles.summaryNote}>* Final price confirmed by driver. Fuel included.</Text>
        </View>
      ) : null}

      <TouchableOpacity style={styles.btn} onPress={handleConfirm}>
        <Text style={styles.btnText}>Continue to Confirm</Text>
      </TouchableOpacity>

      {/* City picker modal */}
      <Modal visible={!!cityModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>
              {cityModal === 'from' ? 'Select Pickup City' : 'Select Destination'}
            </Text>
            <TextInput
              style={styles.searchInput}
              placeholder="Search city or region..."
              value={citySearch}
              onChangeText={setCitySearch}
              autoFocus
            />
            <FlatList
              data={filteredCities}
              keyExtractor={(c) => c.name}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.cityOption} onPress={() => selectCity(item)}>
                  <Text style={styles.cityOptionIcon}>📍</Text>
                  <View>
                    <Text style={styles.cityOptionName}>{item.name}</Text>
                    <Text style={styles.cityOptionRegion}>{item.region} Region</Text>
                  </View>
                </TouchableOpacity>
              )}
            />
            <TouchableOpacity style={styles.modalClose} onPress={() => setCityModal(null)}>
              <Text style={styles.modalCloseText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  modeRow: { flexDirection: 'row', gap: 12, padding: 16 },
  modeCard: {
    flex: 1, borderRadius: 14, borderWidth: 2, borderColor: COLORS.lightGray,
    padding: 14, alignItems: 'center', backgroundColor: COLORS.white,
  },
  modeCardActive: { borderColor: COLORS.primary, backgroundColor: '#FFF3CC' },
  modeIcon: { fontSize: 28, marginBottom: 6 },
  modeLabel: { fontSize: 14, fontWeight: '800', color: COLORS.textLight },
  modeLabelActive: { color: COLORS.primary },
  modeSub: { fontSize: 11, color: COLORS.gray, marginTop: 2, textAlign: 'center' },
  modeSubActive: { color: COLORS.accent },
  card: {
    backgroundColor: COLORS.white, borderRadius: 16, padding: 16,
    marginHorizontal: 16, marginBottom: 14,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: 14 },
  cityRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  cityDot: { width: 12, height: 12, borderRadius: 6 },
  cityInfo: { flex: 1 },
  cityLabel: { fontSize: 11, color: COLORS.textLight, marginBottom: 2 },
  cityValue: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  cityPlaceholder: { color: COLORS.textLight, fontWeight: '400' },
  cityArrow: { fontSize: 20, color: COLORS.textLight },
  routeDivider: { height: 1, backgroundColor: COLORS.lightGray, marginVertical: 8, marginLeft: 24 },
  distanceBadge: {
    backgroundColor: '#FFF3CC', borderRadius: 8, paddingHorizontal: 10,
    paddingVertical: 4, alignSelf: 'flex-start', marginTop: 8,
  },
  distanceText: { fontSize: 12, color: COLORS.primary, fontWeight: '700' },
  dateRow: { flexDirection: 'row', gap: 12 },
  dateField: { flex: 1 },
  fieldLabel: { fontSize: 12, color: COLORS.textLight, marginBottom: 6 },
  fieldInput: {
    borderWidth: 1.5, borderColor: COLORS.lightGray, borderRadius: 10,
    paddingHorizontal: 12, height: 46, fontSize: 14, color: COLORS.text,
  },
  daysSection: { marginTop: 14 },
  daysRow: { flexDirection: 'row', alignItems: 'center', gap: 20, marginTop: 8 },
  dayBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#FFF3CC', justifyContent: 'center', alignItems: 'center',
    borderWidth: 1.5, borderColor: COLORS.primary,
  },
  dayBtnText: { fontSize: 22, color: COLORS.primary, fontWeight: '700', lineHeight: 26 },
  daysValue: { fontSize: 18, fontWeight: '800', color: COLORS.text, minWidth: 120, textAlign: 'center' },
  seatsHint: { fontSize: 12, color: COLORS.textLight, marginTop: 8 },
  vehicleRow: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 12,
    paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: COLORS.lightGray,
  },
  vehicleRowActive: { backgroundColor: '#FFF3CC', borderRadius: 12, paddingHorizontal: 8, marginHorizontal: -8 },
  vehicleIcon: { fontSize: 32, marginTop: 2 },
  vehicleInfo: { flex: 1 },
  vehicleName: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  vehicleNameActive: { color: COLORS.primary },
  vehicleDesc: { fontSize: 12, color: COLORS.textLight, marginTop: 2, marginBottom: 6 },
  featureRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  featureChip: {
    backgroundColor: COLORS.lightGray, borderRadius: 6,
    paddingHorizontal: 6, paddingVertical: 2,
  },
  featureText: { fontSize: 10, color: COLORS.text, fontWeight: '600' },
  vehiclePrice: { alignItems: 'flex-end', minWidth: 60 },
  vehiclePriceMain: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  vehiclePriceActive: { color: COLORS.primary },
  vehiclePriceSub: { fontSize: 11, color: COLORS.textLight },
  notesInput: {
    borderWidth: 1.5, borderColor: COLORS.lightGray, borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: COLORS.text,
    minHeight: 80, textAlignVertical: 'top',
  },
  summaryCard: {
    backgroundColor: '#FFF3CC', borderRadius: 16, padding: 16,
    marginHorizontal: 16, marginBottom: 14,
  },
  summaryTitle: { fontSize: 15, fontWeight: '800', color: COLORS.primary, marginBottom: 12 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  summaryLabel: { fontSize: 13, color: COLORS.textLight },
  summaryValue: { fontSize: 13, fontWeight: '600', color: COLORS.text },
  summaryTotal: { borderTopWidth: 1, borderTopColor: COLORS.primary, paddingTop: 10, marginTop: 4 },
  summaryTotalLabel: { fontSize: 15, fontWeight: '700', color: COLORS.primary },
  summaryTotalValue: { fontSize: 22, fontWeight: '900', color: COLORS.primary },
  summaryNote: { fontSize: 11, color: COLORS.textLight, marginTop: 8, fontStyle: 'italic' },
  btn: {
    backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 18,
    alignItems: 'center', marginHorizontal: 16, marginBottom: 8,
  },
  btnText: { color: COLORS.white, fontSize: 16, fontWeight: '800' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: COLORS.white, borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 20, maxHeight: '80%',
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: COLORS.text, marginBottom: 14, textAlign: 'center' },
  searchInput: {
    borderWidth: 1.5, borderColor: COLORS.lightGray, borderRadius: 12,
    paddingHorizontal: 14, height: 48, fontSize: 15, color: COLORS.text, marginBottom: 12,
  },
  cityOption: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: COLORS.lightGray,
  },
  cityOptionIcon: { fontSize: 20 },
  cityOptionName: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  cityOptionRegion: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
  modalClose: { paddingVertical: 16, alignItems: 'center', marginTop: 8 },
  modalCloseText: { color: COLORS.error, fontWeight: '700', fontSize: 15 },
});
