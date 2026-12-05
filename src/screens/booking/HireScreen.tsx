import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { VEHICLE_TYPES, GHANA_CITIES, VehicleType } from '../../utils/constants';
import { useRideStore } from '../../store/rideStore';
import { parseDMY, isValidTime } from '../../utils/date';
import { getHireRates } from '../../services/api';
import { isLiveSession } from '../../services/socket';
import { FUEL_POLICY, hireZone, HireRates, HireZone } from '../../utils/zones';
import {
  Alert, AppBar, Button, Card, colors, Icon, IconButton, IconTile, KeyValue, radius, RadioRow, Row, Screen,
  SectionHeader, Segmented, shadow, space, TextField, Txt, useResponsive,
 VehicleArt,
} from '../../ui';

/** Built-in day rates until the admin-set ones load (same value for both zones). */
const DEFAULT_RATES: HireRates = Object.fromEntries(
  VEHICLE_TYPES.map((v) => [v.id, { insideAccra: v.pricePerDay, outsideAccra: v.pricePerDay }]),
);

/** Hire is priced by the day: the zone's day rate × days (a same-day trip is one day). */
function calcPrice(rates: HireRates, vehicle: VehicleType, zone: HireZone, days: number, mode: 'short' | 'long'): number {
  const r = rates[vehicle.id] ?? DEFAULT_RATES[vehicle.id];
  return (zone === 'inside' ? r.insideAccra : r.outsideAccra) * (mode === 'long' ? days : 1);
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

export default function HireScreen({ navigation, route }: any) {
  const { setDestination, setVehicleType, setHireBooking, setTripMode } = useRideStore();
  const { isTablet } = useResponsive();

  // "Book This Vehicle" on Available Cars passes preselectedVehicle.
  const preselected = VEHICLE_TYPES.find((v) => v.id === route?.params?.preselectedVehicle);

  const [tripMode, setLocalTripMode] = useState<'short' | 'long'>('short');
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleType>(preselected ?? VEHICLE_TYPES[0]);
  // Pickup is usually "Current Location", which is not a city. Default to Accra until GPS → city lookup exists.
  const [fromCity, setFromCity] = useState('Accra, Greater Accra');
  const [toCity, setToCity] = useState('');
  const [days, setDays] = useState(1);
  const [passengers, setPassengers] = useState(1);
  const [startDate, setStartDate] = useState('');
  const [startTime, setStartTime] = useState('08:00');
  const [notes, setNotes] = useState('');
  const [cityModal, setCityModal] = useState<'from' | 'to' | null>(null);
  const [citySearch, setCitySearch] = useState('');
  // Admins can change the day rates any time; always price with the latest.
  const [rates, setRates] = useState<HireRates>(DEFAULT_RATES);
  useEffect(() => {
    if (!isLiveSession()) return;
    getHireRates().then((r) => r.data?.rates && setRates({ ...DEFAULT_RATES, ...r.data.rates })).catch(() => {});
  }, []);

  const dateOptions = useMemo(() => {
    const fmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
    return Array.from({ length: 14 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() + i);
      const dmy = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
      const parts = fmt.format(d).replace(',', '').split(' ');
      return { dmy, top: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : parts[0], bottom: parts.slice(1).join(' ') };
    });
  }, []);

  const estimatedKm = estimateKm(fromCity.split(',')[0], toCity.split(',')[0]);
  const cityAt = (label: string) => {
    const c = GHANA_CITIES.find((x) => x.name === label.split(',')[0]?.trim());
    return c ? { lat: c.lat, lng: c.lng } : undefined;
  };
  const zone = hireZone(cityAt(fromCity), toCity ? cityAt(toCity) : cityAt(fromCity));
  const estimatedPrice = calcPrice(rates, selectedVehicle, zone, days, tripMode);
  const dayRate = calcPrice(rates, selectedVehicle, zone, 1, 'short');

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
    if (!startDate) { Alert.alert('Pick a date', 'Choose your travel date.'); return; }
    // Free-text dates were sent as-is and rejected by the DATE column.
    const travelDate = parseDMY(startDate);
    if (!travelDate) { Alert.alert('Invalid date', 'Enter the date as DD/MM/YYYY, e.g. 24/12/2026.'); return; }
    const today = new Date(); today.setHours(0, 0, 0, 0);
    if (travelDate < today) { Alert.alert('Invalid date', 'The travel date cannot be in the past.'); return; }
    if (!isValidTime(startTime)) { Alert.alert('Invalid time', 'Enter the time as HH:MM (24-hour), e.g. 08:30.'); return; }
    if (passengers < 1) { Alert.alert('Passengers', 'Please add at least 1 passenger.'); return; }
    if (passengers > selectedVehicle.seats) {
      Alert.alert('Too many passengers', `${selectedVehicle.name} seats up to ${selectedVehicle.seats}.`);
      return;
    }

    const fromCityName = fromCity.split(',')[0]?.trim() ?? 'Accra';
    const toCityName = toCity.split(',')[0]?.trim() ?? '';
    const km = estimateKm(fromCityName, toCityName);
    const price = estimatedPrice;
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

  const Stepper = ({ value, onChange, min, max, label }: { value: number; onChange: (n: number) => void; min: number; max: number; label: string }) => (
    <Row justify="space-between" style={styles.stepper}>
      <Txt variant="bodyStrong">{label}</Txt>
      <Row gap={space.sm}>
        <IconButton icon="minus" size={36} variant="soft" disabled={value <= min} onPress={() => onChange(Math.max(min, value - 1))} accessibilityLabel={`Fewer ${label}`} />
        <Txt variant="h3" style={{ minWidth: 28, textAlign: 'center' }}>{value}</Txt>
        <IconButton icon="plus" size={36} variant="soft" disabled={value >= max} onPress={() => onChange(Math.min(max, value + 1))} accessibilityLabel={`More ${label}`} />
      </Row>
    </Row>
  );

  const summary = toCity ? (
    <Card variant="dark">
      <Txt variant="overline" color={colors.onDarkMuted}>Estimated total</Txt>
      <Txt variant="numeric" color={colors.gold} style={{ marginTop: 4 }}>GH₵{estimatedPrice.toFixed(0)}</Txt>
      <View style={{ height: 1, backgroundColor: colors.espressoLine, marginVertical: space.md }} />
      {[
        ['Vehicle', selectedVehicle.name],
        ['Route', toCity === fromCity ? `Around ${fromCity.split(',')[0]}` : `${fromCity.split(',')[0]} to ${toCity.split(',')[0]}`],
        ['Day rate', `GH₵${dayRate.toFixed(0)} · ${zone === 'inside' ? 'inside Greater Accra' : 'outside Greater Accra'}`],
        ['Duration', `${tripMode === 'long' ? days : 1} ${tripMode === 'long' && days !== 1 ? 'days' : 'day'}`],
      ].map(([k, v]) => (
        <Row key={k} justify="space-between" style={{ paddingVertical: 4 }}>
          <Txt variant="small" color={colors.onDarkSoft}>{k}</Txt>
          <Txt variant="smallStrong" color={colors.onDark}>{v}</Txt>
        </Row>
      ))}
      <Row gap={6} align="flex-start" style={{ marginTop: space.sm }}>
        <Icon name="fuel" size={14} color={colors.gold} />
        <Txt variant="caption" color={colors.onDarkSoft} style={{ flex: 1 }}>{FUEL_POLICY}</Txt>
      </Row>
      <Row gap={6} align="flex-start" style={{ marginTop: 4 }}>
        <Icon name="user" size={14} color={colors.gold} />
        <Txt variant="caption" color={colors.onDarkSoft} style={{ flex: 1 }}>A MABS driver comes with the car. No deposit.</Txt>
      </Row>
    </Card>
  ) : null;

  return (
    <Screen
      width={isTablet ? 'wide' : 'content'}
      header={<AppBar title="Hire a vehicle" subtitle="Intercity trips and multi-day hire" onBack={() => navigation.goBack()} />}
      footer={<Button title={toCity ? `Continue · GH₵${estimatedPrice.toFixed(0)}` : 'Continue'} iconRight="forward" onPress={handleConfirm} />}>
      <View style={[isTablet && { flexDirection: 'row', gap: space.xl, alignItems: 'flex-start' }]}>
        <View style={{ flex: 1 }}>
          <Segmented
            options={[{ value: 'short', label: 'Same-day trip' }, { value: 'long', label: 'Multi-day hire' }]}
            value={tripMode}
            onChange={(m) => { setLocalTripMode(m as any); setTripMode(m as any); }}
          />

          <SectionHeader title="Route" />
          <Card padded={false}>
            {(['from', 'to'] as const).map((k, i) => (
              <Pressable key={k} onPress={() => setCityModal(k)} style={({ hovered }: any) => [styles.cityRow, i === 1 && styles.cityRowBorder, hovered && { backgroundColor: colors.surfaceAlt }]}>
                <View style={[styles.cityDot, k === 'from' ? { backgroundColor: colors.gold } : { backgroundColor: colors.espresso, borderRadius: 3 }]} />
                <View style={{ flex: 1 }}>
                  <Txt variant="caption">{k === 'from' ? 'From' : 'To'}</Txt>
                  <Txt variant="bodyStrong" color={(k === 'from' ? fromCity : toCity) ? colors.ink : colors.placeholder}>
                    {k === 'from' ? fromCity : toCity || 'Choose destination city'}
                  </Txt>
                </View>
                {k === 'to' && toCity ? <Txt variant="caption">~{estimatedKm} km</Txt> : null}
                <Icon name="chevron" size={18} color={colors.placeholder} />
              </Pressable>
            ))}
          </Card>

          <SectionHeader title="Travel date" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.xs, paddingRight: space.lg }}>
            {dateOptions.map((d) => {
              const active = startDate === d.dmy;
              return (
                <Pressable key={d.dmy} onPress={() => setStartDate(d.dmy)} style={[styles.day, active && styles.dayActive]}>
                  <Txt variant="caption" color={active ? colors.espresso : colors.muted}>{d.top}</Txt>
                  <Txt variant="bodyStrong">{d.bottom}</Txt>
                </Pressable>
              );
            })}
          </ScrollView>
          <TextField label="Pickup time" placeholder="HH:MM" value={startTime} onChangeText={setStartTime}
            prefix={<Icon name="clock" size={18} color={colors.muted} />} style={{ marginTop: space.md }} hint="24-hour time, e.g. 08:30" />

          <SectionHeader title="Trip details" />
          <Card padded={false}>
            {tripMode === 'long' ? <Stepper label="Days" value={days} onChange={setDays} min={1} max={30} /> : null}
            <Stepper label="Passengers" value={passengers} onChange={setPassengers} min={1} max={selectedVehicle.seats} />
          </Card>
          <Txt variant="caption" style={{ marginTop: space.xs }}>{selectedVehicle.name} seats up to {selectedVehicle.seats}.</Txt>

          <SectionHeader title="Vehicle" />
          <View style={{ gap: space.xs }}>
            {VEHICLE_TYPES.map((v) => (
              <RadioRow
                key={v.id}
                leading={<View style={{ width: 64, alignItems: 'center' }}><VehicleArt type={v.id} width={60} paint={selectedVehicle.id === v.id ? colors.gold : '#D9CBB4'} /></View>}
                title={v.name}
                subtitle={`${v.seats} seats · GH₵${(rates[v.id] ?? DEFAULT_RATES[v.id]).insideAccra}/day in Accra · GH₵${(rates[v.id] ?? DEFAULT_RATES[v.id]).outsideAccra} outside`}
                selected={selectedVehicle.id === v.id}
                onPress={() => { setSelectedVehicle(v); setVehicleType(v.id); setPassengers((p) => Math.min(p, v.seats)); }}
              />
            ))}
          </View>

          <SectionHeader title="Notes for the driver" />
          <TextField placeholder="Child seat, extra luggage, airport pickup…" multiline value={notes} onChangeText={setNotes} />
        </View>

        {isTablet ? (
          <View style={{ width: 340, marginTop: space.xxl }}>{summary ?? (
            <Card variant="flat"><Txt variant="small" align="center">Choose a destination to see your estimate.</Txt></Card>
          )}</View>
        ) : summary ? <View style={{ marginTop: space.xl }}>{summary}</View> : null}
      </View>

      <Modal visible={!!cityModal} animationType="fade" transparent onRequestClose={() => setCityModal(null)}>
        <Pressable style={styles.overlay} onPress={() => setCityModal(null)}>
          <Pressable style={styles.sheet}>
            <Row justify="space-between" style={{ marginBottom: space.md }}>
              <Txt variant="h2">{cityModal === 'from' ? 'Pickup city' : 'Destination city'}</Txt>
              <IconButton icon="close" variant="soft" size={36} onPress={() => setCityModal(null)} accessibilityLabel="Close" />
            </Row>
            <TextField placeholder="Search city or region" value={citySearch} onChangeText={setCitySearch} autoFocus
              prefix={<Icon name="search" size={18} color={colors.muted} />} />
            <FlatList
              style={{ marginTop: space.sm }}
              data={filteredCities}
              keyExtractor={(c) => c.name}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => (
                <Pressable onPress={() => selectCity(item)} style={({ hovered }: any) => [styles.cityOption, hovered && { backgroundColor: colors.surfaceAlt }]}>
                  <IconTile icon="pin" tone="neutral" size={36} />
                  <View style={{ flex: 1 }}>
                    <Txt variant="bodyStrong">{item.name}</Txt>
                    <Txt variant="caption">{item.region} Region</Txt>
                  </View>
                </Pressable>
              )}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cityRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg, paddingVertical: space.md },
  cityRowBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  cityDot: { width: 12, height: 12, borderRadius: 6 },
  day: {
    width: 84, paddingVertical: space.sm, borderRadius: radius.md, alignItems: 'center', gap: 2,
    backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border,
  },
  dayActive: { backgroundColor: colors.gold, borderColor: colors.gold },
  stepper: { paddingHorizontal: space.lg, paddingVertical: space.sm, minHeight: 60 },
  overlay: { flex: 1, backgroundColor: 'rgba(28,20,16,0.45)', justifyContent: 'flex-end', alignItems: 'center' },
  sheet: {
    width: '100%', maxWidth: 520, maxHeight: '80%', backgroundColor: colors.canvas, padding: space.lg,
    borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, ...shadow.lg,
  },
  cityOption: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm, paddingHorizontal: space.xs, borderRadius: radius.sm },
});
