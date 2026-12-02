import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { VEHICLE_TYPES } from '../../utils/constants';
import { DEMO_FALLBACKS } from '../../utils/devMode';
import {
  Alert, AppBar, Button, Card, Chip, colors, IconTile, KeyValue, radius, RadioRow, Screen, SectionHeader, space, Txt,
} from '../../ui';

const HOURS = Array.from({ length: 18 }, (_, i) => i + 5); // 05:00 – 22:00

function nextDays(n: number) {
  const fmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  return Array.from({ length: n }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const [weekday, ...rest] = fmt.format(d).replace(',', '').split(' ');
    return { label: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : weekday, date: rest.join(' '), full: fmt.format(d) };
  });
}

export default function ScheduleRideScreen({ navigation }: any) {
  const days = useMemo(() => nextDays(7), []);
  const [selectedDay, setSelectedDay] = useState(0);
  const [selectedHour, setSelectedHour] = useState<number | null>(null);
  const [vehicleType, setVehicleType] = useState(VEHICLE_TYPES[0].id);
  const nowHour = new Date().getHours();
  const isPast = (h: number) => selectedDay === 0 && h <= nowHour;
  const timeLabel = selectedHour === null ? '—' : `${String(selectedHour).padStart(2, '0')}:00`;

  const handleSchedule = () => {
    if (selectedHour === null || isPast(selectedHour)) {
      Alert.alert('Pick a time', 'Choose a pickup time later than now.');
      return;
    }
    // TODO(upgrade): persist via a /rides/schedule endpoint + reminder push.
    if (!DEMO_FALLBACKS) {
      Alert.alert('Coming soon', 'Scheduled rides are not available yet. Please book a ride now instead.');
      return;
    }
    Alert.alert(
      'Ride scheduled (demo)',
      `Your ride is booked for ${days[selectedDay].full} at ${timeLabel}. We'll remind you 30 minutes before.`,
      [{ text: 'Done', onPress: () => navigation.navigate('MainTabs') }],
    );
  };

  return (
    <Screen
      header={<AppBar title="Schedule a ride" subtitle="Book up to 7 days ahead" onBack={() => navigation.goBack()} />}
      footer={<Button title={selectedHour === null ? 'Choose a time' : `Schedule for ${timeLabel}`} onPress={handleSchedule} disabled={selectedHour === null} />}>
      <SectionHeader title="Day" style={{ marginTop: space.xs }} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.xs, paddingRight: space.lg }}>
        {days.map((d, i) => {
          const active = selectedDay === i;
          return (
            <Pressable
              key={d.full}
              onPress={() => { setSelectedDay(i); if (selectedHour !== null && i === 0 && selectedHour <= nowHour) setSelectedHour(null); }}
              style={[styles.day, active && styles.dayActive]}>
              <Txt variant="caption" color={active ? colors.espresso : colors.muted}>{d.label}</Txt>
              <Txt variant="bodyStrong" color={colors.ink}>{d.date}</Txt>
            </Pressable>
          );
        })}
      </ScrollView>

      <SectionHeader title="Pickup time" />
      <View style={styles.grid}>
        {HOURS.map((h) => {
          const disabled = isPast(h);
          const active = selectedHour === h;
          return (
            <Pressable
              key={h}
              disabled={disabled}
              onPress={() => setSelectedHour(h)}
              style={[styles.time, active && styles.timeActive, disabled && { opacity: 0.35 }]}>
              <Txt variant="smallStrong" color={active ? colors.espresso : colors.ink}>{`${String(h).padStart(2, '0')}:00`}</Txt>
            </Pressable>
          );
        })}
      </View>

      <SectionHeader title="Vehicle" />
      <View style={{ gap: space.xs }}>
        {VEHICLE_TYPES.map((v) => (
          <RadioRow key={v.id} icon={v.icon} title={v.name} subtitle={`${v.seats} seats · from GH₵${v.baseFare}`}
            selected={vehicleType === v.id} onPress={() => setVehicleType(v.id)} />
        ))}
      </View>

      <Card variant="tinted" style={{ marginTop: space.xl }}>
        <Txt variant="overline" color={colors.goldText} style={{ marginBottom: space.xs }}>Summary</Txt>
        <KeyValue label="Day" value={days[selectedDay].full} />
        <KeyValue label="Time" value={timeLabel} />
        <KeyValue label="Vehicle" value={VEHICLE_TYPES.find((v) => v.id === vehicleType)?.name ?? ''} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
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
