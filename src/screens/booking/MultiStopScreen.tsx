import React, { useState } from 'react';
import { Platform, StyleSheet, TextInput, View } from 'react-native';
import { VEHICLE_TYPES } from '../../utils/constants';
import { useRideStore } from '../../store/rideStore';
import {
  Alert, AppBar, Button, Card, colors, fonts, IconButton, IconTile, KeyValue, radius, Row, Screen, space, Txt,
} from '../../ui';

interface Stop {
  id: string;
  address: string;
}

const STOP_FEE = 5; // GH₵ per extra stop (matches backend EXTRA_STOP_FEE)
const MAX_STOPS = 5;

export default function MultiStopScreen({ navigation }: any) {
  const { pickup, selectedVehicleType } = useRideStore();
  const [stops, setStops] = useState<Stop[]>([
    { id: '1', address: '' },
    { id: '2', address: '' },
  ]);

  const vehicle = VEHICLE_TYPES.find((v) => v.id === selectedVehicleType) ?? VEHICLE_TYPES[0];
  const extraStops = Math.max(0, stops.filter((s) => s.address.trim()).length - 1);
  const extraCharge = extraStops * STOP_FEE;

  const addStop = () => {
    if (stops.length >= MAX_STOPS) { Alert.alert('Stop limit reached', `You can add up to ${MAX_STOPS} stops.`); return; }
    // insert before the final destination
    setStops((prev) => [...prev.slice(0, -1), { id: Date.now().toString(), address: '' }, prev[prev.length - 1]]);
  };

  const removeStop = (id: string) => {
    if (stops.length <= 2) return;
    setStops((prev) => prev.filter((s) => s.id !== id));
  };

  const updateStop = (id: string, address: string) => {
    setStops((prev) => prev.map((s) => (s.id === id ? { ...s, address } : s)));
  };

  const handleContinue = () => {
    const filled = stops.filter((s) => s.address.trim());
    if (filled.length < 2) { Alert.alert('Add your stops', 'Enter at least one stop and a final destination.'); return; }
    navigation.navigate('BookRide', { multiStops: stops, extraCharge }, { pop: true });
  };

  return (
    <Screen
      header={<AppBar title="Multi-stop ride" subtitle={`Up to ${MAX_STOPS} stops · GH₵${STOP_FEE} per extra stop`} onBack={() => navigation.goBack()} />}
      footer={<Button title="Continue" iconRight="forward" onPress={handleContinue} />}>
      <Card padded={false} style={{ paddingVertical: space.sm }}>
        <View style={styles.row}>
          <View style={styles.railCol}>
            <View style={[styles.node, { backgroundColor: colors.gold }]} />
            <View style={styles.line} />
          </View>
          <View style={styles.field}>
            <Txt variant="caption">Pickup</Txt>
            <Txt variant="bodyStrong" numberOfLines={1}>{pickup?.address ?? 'Current location'}</Txt>
          </View>
        </View>

        {stops.map((stop, index) => {
          const last = index === stops.length - 1;
          return (
            <View key={stop.id} style={styles.row}>
              <View style={styles.railCol}>
                <View style={[styles.node, last ? styles.nodeEnd : styles.nodeStop]} />
                {!last ? <View style={styles.line} /> : null}
              </View>
              <View style={styles.field}>
                <Txt variant="caption">{last ? 'Final destination' : `Stop ${index + 1}`}</Txt>
                <TextInput
                  style={styles.input}
                  placeholder={last ? 'Where does the trip end?' : 'Add a stop'}
                  placeholderTextColor={colors.placeholder}
                  value={stop.address}
                  onChangeText={(v) => updateStop(stop.id, v)}
                />
              </View>
              {stops.length > 2 && !last ? (
                <IconButton icon="close" variant="soft" size={34} onPress={() => removeStop(stop.id)} accessibilityLabel="Remove stop" />
              ) : <View style={{ width: 34 }} />}
            </View>
          );
        })}
      </Card>

      <Button
        title="Add another stop"
        variant="secondary"
        icon="plus"
        size="md"
        onPress={addStop}
        disabled={stops.length >= MAX_STOPS}
        style={{ marginTop: space.md }}
      />

      <Card style={{ marginTop: space.xl }}>
        <Row gap={space.sm}>
          <IconTile icon={vehicle.icon} tone="gold" />
          <View style={{ flex: 1 }}>
            <Txt variant="bodyStrong">{vehicle.name}</Txt>
            <Txt variant="small">GH₵{vehicle.baseFare} base fare</Txt>
          </View>
        </Row>
        <View style={{ height: 1, backgroundColor: colors.border, marginVertical: space.md }} />
        <KeyValue label="Extra stops" value={String(extraStops)} />
        <KeyValue label="Stop fees" value={`GH₵${extraCharge}`} strong />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'stretch', gap: space.sm, paddingHorizontal: space.md, minHeight: 64 },
  railCol: { width: 14, alignItems: 'center', paddingTop: 22 },
  node: { width: 12, height: 12, borderRadius: 6 },
  nodeStop: { backgroundColor: colors.surface, borderWidth: 3, borderColor: colors.inkSoft },
  nodeEnd: { backgroundColor: colors.espresso, borderRadius: 3 },
  line: { flex: 1, width: 2, backgroundColor: colors.border, marginTop: 4 },
  field: {
    flex: 1, justifyContent: 'center', paddingVertical: space.xs, gap: 2,
    borderBottomWidth: 1, borderBottomColor: colors.border, alignSelf: 'stretch',
  },
  input: {
    fontFamily: fonts.semibold, fontSize: 15, color: colors.ink, padding: 0, height: 24,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
  },
});
