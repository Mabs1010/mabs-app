import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { VEHICLE_TYPES } from '../../utils/constants';
import { DEMO_FALLBACKS } from '../../utils/devMode';
import { requestRide } from '../../services/api';
import { useRideStore } from '../../store/rideStore';
import { haversineKm, estimateFare } from '../../utils/pricing';
import PlacePicker, { PickedPlace } from '../../components/PlacePicker';
import {
  Alert, AppBar, Button, Card, colors, Icon, KeyValue, radius, RadioRow, Screen, SectionHeader, space, Txt,
} from '../../ui';

const HOURS = Array.from({ length: 18 }, (_, i) => i + 5); // 05:00 – 22:00
const MINUTES = [0, 30];

function nextDays(n: number) {
  const fmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  return Array.from({ length: n }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    d.setHours(0, 0, 0, 0);
    const [weekday, ...rest] = fmt.format(d).replace(',', '').split(' ');
    return { label: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : weekday, date: rest.join(' '), full: fmt.format(d), at: d };
  });
}

export default function ScheduleRideScreen({ navigation }: any) {
  const pickup = useRideStore((s) => s.pickup);
  const days = useMemo(() => nextDays(7), []);
  const [selectedDay, setSelectedDay] = useState(0);
  const [slot, setSlot] = useState<{ h: number; m: number } | null>(null);
  const [vehicleType, setVehicleType] = useState(VEHICLE_TYPES[0].id);
  const [from, setFrom] = useState<PickedPlace | null>(
    pickup ? { name: 'Pickup', address: pickup.address, latitude: pickup.latitude, longitude: pickup.longitude } : null,
  );
  const [to, setTo] = useState<PickedPlace | null>(null);
  const [picking, setPicking] = useState<'from' | 'to' | null>(null);
  const [loading, setLoading] = useState(false);

  // Must be at least 30 minutes from now (the API enforces the same rule).
  const earliest = Date.now() + 30 * 60 * 1000;
  const timeFor = (h: number, m: number) => {
    const d = new Date(days[selectedDay].at);
    d.setHours(h, m, 0, 0);
    return d;
  };
  const tooSoon = (h: number, m: number) => timeFor(h, m).getTime() < earliest;
  const when = slot ? timeFor(slot.h, slot.m) : null;
  const label = slot ? `${String(slot.h).padStart(2, '0')}:${String(slot.m).padStart(2, '0')}` : '—';
  const km = from && to ? haversineKm(from, to) * 1.25 : 0;
  const fare = from && to ? estimateFare(vehicleType, km) : null;

  const handleSchedule = async () => {
    if (!from || !to) { Alert.alert('Add your trip', 'Choose a pickup and a destination.'); return; }
    if (!when || when.getTime() < earliest) { Alert.alert('Pick a later time', 'Schedule at least 30 minutes ahead.'); return; }
    setLoading(true);
    try {
      await requestRide({
        pickupLat: from.latitude, pickupLng: from.longitude, pickupAddress: from.address,
        destLat: to.latitude, destLng: to.longitude, destAddress: to.address,
        vehicleType, scheduledFor: when.toISOString(),
      });
      Alert.alert('Ride scheduled', `${days[selectedDay].full} at ${label}. We'll remind you 30 minutes before and find your driver 10 minutes before pickup.`,
        [{ text: 'Done', onPress: () => navigation.navigate('MainTabs', { screen: 'RideHistory' }, { pop: true }) }]);
    } catch (err: any) {
      if (!err?.response && DEMO_FALLBACKS) {
        Alert.alert('Ride scheduled (demo)', `${days[selectedDay].full} at ${label}. The backend isn't running, so nothing was saved.`,
          [{ text: 'Done', onPress: () => navigation.navigate('MainTabs', undefined, { pop: true }) }]);
      } else {
        Alert.alert("Couldn't schedule", err?.response?.data?.error ?? 'Check your connection and try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen
      header={<AppBar title="Schedule a ride" subtitle="Book 30 minutes to 7 days ahead" onBack={() => navigation.goBack()} />}
      footer={<Button title={slot && to ? `Schedule for ${label}` : 'Choose trip and time'} onPress={handleSchedule}
        loading={loading} disabled={!slot || !to || !from} />}>
      <SectionHeader title="Trip" style={{ marginTop: space.xs }} />
      <Card padded={false}>
        {(['from', 'to'] as const).map((k, i) => {
          const p = k === 'from' ? from : to;
          return (
            <Pressable key={k} onPress={() => setPicking(k)} accessibilityRole="button"
              style={({ hovered }: any) => [styles.place, i === 1 && styles.placeBorder, hovered && { backgroundColor: colors.surfaceAlt }]}>
              <View style={[styles.dot, k === 'from' ? { backgroundColor: colors.gold } : { backgroundColor: colors.espresso, borderRadius: 3 }]} />
              <View style={{ flex: 1 }}>
                <Txt variant="caption">{k === 'from' ? 'Pickup' : 'Destination'}</Txt>
                <Txt variant="bodyStrong" numberOfLines={1} color={p ? colors.ink : colors.placeholder}>
                  {p?.address ?? (k === 'from' ? 'Choose pickup' : 'Where are you going?')}
                </Txt>
              </View>
              <Icon name="chevron" size={18} color={colors.placeholder} />
            </Pressable>
          );
        })}
      </Card>

      <SectionHeader title="Day" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.xs, paddingRight: space.lg }}>
        {days.map((d, i) => {
          const active = selectedDay === i;
          return (
            <Pressable key={d.full} accessibilityRole="button"
              onPress={() => { setSelectedDay(i); setSlot(null); }}
              style={[styles.day, active && styles.dayActive]}>
              <Txt variant="caption" color={active ? colors.espresso : colors.muted}>{d.label}</Txt>
              <Txt variant="bodyStrong" color={colors.ink}>{d.date}</Txt>
            </Pressable>
          );
        })}
      </ScrollView>

      <SectionHeader title="Pickup time" />
      <View style={styles.grid}>
        {HOURS.flatMap((h) => MINUTES.map((m) => ({ h, m }))).map(({ h, m }) => {
          const disabled = tooSoon(h, m);
          const active = slot?.h === h && slot?.m === m;
          return (
            <Pressable key={`${h}:${m}`} disabled={disabled} accessibilityRole="button"
              onPress={() => setSlot({ h, m })}
              style={[styles.time, active && styles.timeActive, disabled && { opacity: 0.3 }]}>
              <Txt variant="smallStrong" color={active ? colors.espresso : colors.ink}>{`${String(h).padStart(2, '0')}:${m ? '30' : '00'}`}</Txt>
            </Pressable>
          );
        })}
      </View>

      <SectionHeader title="Vehicle" />
      <View style={{ gap: space.xs }}>
        {VEHICLE_TYPES.map((v) => (
          <RadioRow key={v.id} icon={v.icon} title={v.name}
            subtitle={from && to ? `${v.seats} seats · about GH₵${estimateFare(v.id, km)}` : `${v.seats} seats · from GH₵${v.baseFare}`}
            selected={vehicleType === v.id} onPress={() => setVehicleType(v.id)} />
        ))}
      </View>

      <Card variant="tinted" style={{ marginTop: space.xl }}>
        <Txt variant="overline" color={colors.goldText} style={{ marginBottom: space.xs }}>Summary</Txt>
        <KeyValue label="When" value={slot ? `${days[selectedDay].full} · ${label}` : '—'} />
        <KeyValue label="Vehicle" value={VEHICLE_TYPES.find((v) => v.id === vehicleType)?.name ?? ''} />
        <KeyValue label="Estimated fare" value={fare != null ? `GH₵${fare}` : '—'} strong />
        <Txt variant="caption" style={{ marginTop: space.xs }}>The final fare is confirmed when the trip starts.</Txt>
      </Card>

      <PlacePicker
        visible={!!picking}
        title={picking === 'from' ? 'Pickup' : 'Destination'}
        onClose={() => setPicking(null)}
        onPick={(p) => { if (picking === 'from') setFrom(p); else setTo(p); setPicking(null); }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  place: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg, paddingVertical: space.md },
  placeBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  dot: { width: 12, height: 12, borderRadius: 6 },
  day: {
    width: 84, paddingVertical: space.sm, borderRadius: radius.md, alignItems: 'center', gap: 2,
    backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border,
  },
  dayActive: { backgroundColor: colors.gold, borderColor: colors.gold },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  time: {
    width: '23%', flexGrow: 1, height: 44, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border,
  },
  timeActive: { backgroundColor: colors.gold, borderColor: colors.gold },
});
