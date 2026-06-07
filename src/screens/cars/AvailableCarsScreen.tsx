import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, FlatList,
} from 'react-native';
import { COLORS, VEHICLE_TYPES } from '../../utils/constants';

const FILTER_TABS = ['All', 'City', 'Intercity', 'Offroad', 'Group'];

const MOCK_AVAILABLE = [
  {
    id: 'c1', vehicleTypeId: 'saloon', make: 'Toyota', model: 'Corolla',
    year: 2021, color: 'Silver', plate: 'GR-2341-21',
    driverName: 'Kofi Asante', driverRating: 4.9, driverTrips: 312,
    available: true, eta: '3 min', city: 'Accra',
  },
  {
    id: 'c2', vehicleTypeId: 'suv', make: 'Toyota', model: 'Land Cruiser',
    year: 2020, color: 'White', plate: 'AS-1122-20',
    driverName: 'Yaw Boateng', driverRating: 4.8, driverTrips: 198,
    available: true, eta: '6 min', city: 'Accra',
  },
  {
    id: 'c3', vehicleTypeId: 'pickup', make: 'Ford', model: 'Ranger',
    year: 2022, color: 'Black', plate: 'GW-5543-22',
    driverName: 'Kwesi Mensah', driverRating: 4.7, driverTrips: 145,
    available: true, eta: '8 min', city: 'Kumasi',
  },
  {
    id: 'c4', vehicleTypeId: 'minivan', make: 'Toyota', model: 'HiAce',
    year: 2019, color: 'White', plate: 'GR-8821-19',
    driverName: 'Abena Sarpong', driverRating: 4.9, driverTrips: 421,
    available: true, eta: '10 min', city: 'Accra',
  },
  {
    id: 'c5', vehicleTypeId: 'saloon', make: 'Hyundai', model: 'Elantra',
    year: 2022, color: 'Blue', plate: 'GR-3312-22',
    driverName: 'Esi Darko', driverRating: 4.6, driverTrips: 89,
    available: false, eta: '—', city: 'Accra',
  },
  {
    id: 'c6', vehicleTypeId: 'suv', make: 'Mitsubishi', model: 'Pajero',
    year: 2020, color: 'Grey', plate: 'NR-4421-20',
    driverName: 'Nana Osei', driverRating: 4.8, driverTrips: 267,
    available: true, eta: '4 min', city: 'Tamale',
  },
  {
    id: 'c7', vehicleTypeId: 'bus', make: 'Toyota', model: 'Coaster',
    year: 2018, color: 'White', plate: 'GR-9901-18',
    driverName: 'Kwame Frimpong', driverRating: 4.7, driverTrips: 534,
    available: true, eta: '15 min', city: 'Accra',
  },
  {
    id: 'c8', vehicleTypeId: 'pickup', make: 'Toyota', model: 'Hilux',
    year: 2021, color: 'Red', plate: 'WR-2211-21',
    driverName: 'Fiifi Aidoo', driverRating: 4.5, driverTrips: 76,
    available: true, eta: '12 min', city: 'Takoradi',
  },
];

export default function AvailableCarsScreen({ navigation }: any) {
  const [activeFilter, setActiveFilter] = useState('All');
  const [selectedType, setSelectedType] = useState<string | null>(null);

  const getVehicleType = (id: string) => VEHICLE_TYPES.find((v) => v.id === id)!;

  const filterMap: Record<string, string[]> = {
    All: [],
    City: ['city'],
    Intercity: ['intercity'],
    Offroad: ['offroad'],
    Group: ['group'],
  };

  const filtered = MOCK_AVAILABLE.filter((car) => {
    const vt = getVehicleType(car.vehicleTypeId);
    const suitableFilter = filterMap[activeFilter];
    const matchesFilter = suitableFilter.length === 0 ||
      suitableFilter.some((f) => vt.suitable.includes(f));
    const matchesType = !selectedType || car.vehicleTypeId === selectedType;
    return matchesFilter && matchesType;
  });

  const available = filtered.filter((c) => c.available);
  const unavailable = filtered.filter((c) => !c.available);

  const renderCar = ({ item }: { item: typeof MOCK_AVAILABLE[0] }) => {
    const vt = getVehicleType(item.vehicleTypeId);
    return (
      <TouchableOpacity
        style={[styles.carCard, !item.available && styles.carCardUnavailable]}
        onPress={() => {
          if (!item.available) return;
          navigation.navigate('Hire', { preselectedVehicle: item.vehicleTypeId });
        }}
        activeOpacity={item.available ? 0.7 : 1}>
        {/* Header */}
        <View style={styles.carHeader}>
          <View style={styles.vehicleIconBox}>
            <Text style={styles.vehicleIcon}>{vt.icon}</Text>
          </View>
          <View style={styles.carInfo}>
            <Text style={styles.carName}>{item.color} {item.make} {item.model} {item.year}</Text>
            <Text style={styles.carPlate}>🪪 {item.plate}</Text>
            <Text style={styles.carType}>{vt.name}</Text>
          </View>
          <View style={[styles.availBadge, !item.available && styles.availBadgeOff]}>
            <Text style={[styles.availText, !item.available && styles.availTextOff]}>
              {item.available ? '● Available' : '● Busy'}
            </Text>
          </View>
        </View>

        {/* Features */}
        <View style={styles.featuresRow}>
          {vt.features.map((f) => (
            <View key={f} style={styles.featureChip}>
              <Text style={styles.featureText}>{f}</Text>
            </View>
          ))}
          <View style={styles.featureChip}>
            <Text style={styles.featureText}>👥 {vt.seats} seats</Text>
          </View>
        </View>

        {/* Driver */}
        <View style={styles.driverRow}>
          <View style={styles.driverAvatar}>
            <Text style={styles.driverAvatarText}>{item.driverName[0]}</Text>
          </View>
          <View style={styles.driverInfo}>
            <Text style={styles.driverName}>{item.driverName}</Text>
            <Text style={styles.driverMeta}>⭐ {item.driverRating} · {item.driverTrips} trips · {item.city}</Text>
          </View>
          {item.available && (
            <View style={styles.etaBadge}>
              <Text style={styles.etaText}>🕐 {item.eta}</Text>
            </View>
          )}
        </View>

        {/* Pricing */}
        <View style={styles.priceRow}>
          <View style={styles.priceItem}>
            <Text style={styles.priceValue}>GH₵{vt.baseFare}</Text>
            <Text style={styles.priceLabel}>Base fare</Text>
          </View>
          <View style={styles.priceDivider} />
          <View style={styles.priceItem}>
            <Text style={styles.priceValue}>GH₵{vt.pricePerKm}/km</Text>
            <Text style={styles.priceLabel}>Per km</Text>
          </View>
          <View style={styles.priceDivider} />
          <View style={styles.priceItem}>
            <Text style={styles.priceValue}>GH₵{vt.pricePerDay}/day</Text>
            <Text style={styles.priceLabel}>Long hire</Text>
          </View>
        </View>

        {item.available && (
          <TouchableOpacity
            style={styles.bookBtn}
            onPress={() => navigation.navigate('Hire', { preselectedVehicle: item.vehicleTypeId })}>
            <Text style={styles.bookBtnText}>Book This Vehicle</Text>
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.back}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Available Cars</Text>
        <Text style={styles.count}>{available.length} available</Text>
      </View>

      {/* Filter tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterContent}>
        {FILTER_TABS.map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.filterTab, activeFilter === tab && styles.filterTabActive]}
            onPress={() => setActiveFilter(tab)}>
            <Text style={[styles.filterTabText, activeFilter === tab && styles.filterTabTextActive]}>
              {tab}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Vehicle type pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.typeScroll}
        contentContainerStyle={styles.typeContent}>
        <TouchableOpacity
          style={[styles.typePill, !selectedType && styles.typePillActive]}
          onPress={() => setSelectedType(null)}>
          <Text style={[styles.typePillText, !selectedType && styles.typePillTextActive]}>All Types</Text>
        </TouchableOpacity>
        {VEHICLE_TYPES.map((v) => (
          <TouchableOpacity
            key={v.id}
            style={[styles.typePill, selectedType === v.id && styles.typePillActive]}
            onPress={() => setSelectedType(selectedType === v.id ? null : v.id)}>
            <Text style={styles.typePillIcon}>{v.icon}</Text>
            <Text style={[styles.typePillText, selectedType === v.id && styles.typePillTextActive]}>
              {v.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <FlatList
        data={[...available, ...unavailable]}
        keyExtractor={(i) => i.id}
        renderItem={renderCar}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>🚗</Text>
            <Text style={styles.emptyText}>No cars match this filter</Text>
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
  count: { fontSize: 13, color: COLORS.primary, fontWeight: '700' },
  filterScroll: { backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.lightGray },
  filterContent: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  filterTab: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
    borderWidth: 1.5, borderColor: COLORS.lightGray,
  },
  filterTabActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterTabText: { fontSize: 13, color: COLORS.textLight, fontWeight: '600' },
  filterTabTextActive: { color: COLORS.white },
  typeScroll: { backgroundColor: COLORS.white },
  typeContent: { paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  typePill: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16,
    borderWidth: 1.5, borderColor: COLORS.lightGray,
  },
  typePillActive: { backgroundColor: '#FFF3CC', borderColor: COLORS.primary },
  typePillIcon: { fontSize: 14 },
  typePillText: { fontSize: 12, color: COLORS.textLight, fontWeight: '600' },
  typePillTextActive: { color: COLORS.primary },
  list: { padding: 16 },
  carCard: {
    backgroundColor: COLORS.white, borderRadius: 16, padding: 16,
    marginBottom: 14, shadowColor: '#000', shadowOpacity: 0.07, shadowRadius: 8, elevation: 3,
  },
  carCardUnavailable: { opacity: 0.6 },
  carHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 12 },
  vehicleIconBox: {
    width: 52, height: 52, borderRadius: 14,
    backgroundColor: '#FFF3CC', justifyContent: 'center', alignItems: 'center',
  },
  vehicleIcon: { fontSize: 28 },
  carInfo: { flex: 1 },
  carName: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  carPlate: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
  carType: { fontSize: 12, color: COLORS.primary, fontWeight: '700', marginTop: 2 },
  availBadge: {
    backgroundColor: '#E8F5E9', borderRadius: 10,
    paddingHorizontal: 8, paddingVertical: 4,
  },
  availBadgeOff: { backgroundColor: '#FFEBEE' },
  availText: { fontSize: 11, color: '#388E3C', fontWeight: '700' },
  availTextOff: { color: COLORS.error },
  featuresRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  featureChip: {
    backgroundColor: COLORS.background, borderRadius: 8,
    paddingHorizontal: 8, paddingVertical: 4,
  },
  featureText: { fontSize: 11, color: COLORS.text, fontWeight: '600' },
  driverRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  driverAvatar: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#FFF3CC', justifyContent: 'center', alignItems: 'center',
  },
  driverAvatarText: { fontSize: 15, fontWeight: '800', color: COLORS.primary },
  driverInfo: { flex: 1 },
  driverName: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  driverMeta: { fontSize: 11, color: COLORS.textLight, marginTop: 2 },
  etaBadge: { backgroundColor: '#FFF3CC', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 },
  etaText: { fontSize: 12, color: COLORS.primary, fontWeight: '700' },
  priceRow: {
    flexDirection: 'row', backgroundColor: COLORS.background,
    borderRadius: 10, padding: 12, marginBottom: 12,
  },
  priceItem: { flex: 1, alignItems: 'center' },
  priceValue: { fontSize: 14, fontWeight: '800', color: COLORS.primary },
  priceLabel: { fontSize: 10, color: COLORS.textLight, marginTop: 2 },
  priceDivider: { width: 1, backgroundColor: COLORS.lightGray },
  bookBtn: {
    backgroundColor: COLORS.primary, borderRadius: 12,
    paddingVertical: 14, alignItems: 'center',
  },
  bookBtnText: { color: COLORS.white, fontWeight: '800', fontSize: 15 },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 15, color: COLORS.textLight },
});
