import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { VEHICLE_TYPES } from '../../utils/constants';
import { MOCK_DRIVERS, getCarColors, MockDriver } from '../../utils/mockData';
import { DEMO_FALLBACKS } from '../../utils/devMode';
import AnimatedAvatar from '../../components/AnimatedAvatar';
import {
  AppBar, Badge, Button, Card, Chip, colors, EmptyState, Icon, IconTile, radius, Row, Screen, space, Txt, useResponsive,
 VehicleArt,
} from '../../ui';

const USE_CASES: { id: string; label: string; match: string[] }[] = [
  { id: 'all', label: 'All', match: [] },
  { id: 'city', label: 'City', match: ['city'] },
  { id: 'intercity', label: 'Intercity', match: ['intercity'] },
  { id: 'offroad', label: 'Offroad', match: ['offroad'] },
  { id: 'group', label: 'Groups', match: ['group'] },
];

function CarCard({ item, onBook }: { item: MockDriver; onBook: () => void }) {
  const vt = VEHICLE_TYPES.find((v) => v.id === item.vehicleTypeId)!;
  const paint = getCarColors(item.color);

  return (
    <Card style={[styles.card, !item.available && { opacity: 0.6 }]}>
      <Row gap={space.sm} align="flex-start">
        <View style={styles.art}><VehicleArt type={vt.id} width={76} paint={paint.dot} muted={!item.available} /></View>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="bodyStrong" numberOfLines={1}>{item.make} {item.model}</Txt>
          <Row gap={6}>
            <View style={[styles.swatch, { backgroundColor: paint.dot, borderColor: paint.border }]} />
            <Txt variant="caption">{item.color} · {item.year}</Txt>
          </Row>
        </View>
        {item.available
          ? <Badge label={item.eta} tone="success" icon="clock" />
          : <Badge label="Busy" tone="neutral" />}
      </Row>

      <View style={styles.plate}><Txt variant="caption" color={colors.ink} style={{ letterSpacing: 1 }}>{item.plate}</Txt></View>

      <Row gap={space.sm} style={styles.driver}>
        <AnimatedAvatar name={item.driverName} size={36} />
        <View style={{ flex: 1 }}>
          <Txt variant="smallStrong" numberOfLines={1}>{item.driverName}</Txt>
          <Row gap={4}>
            <Icon name="star" size={12} color={colors.star} fill />
            <Txt variant="caption">{item.driverRating} · {item.driverTrips} trips · {item.city}</Txt>
          </Row>
        </View>
      </Row>

      <Txt variant="caption" numberOfLines={1} style={{ marginTop: space.sm }}>
        {vt.name} · {vt.seats} seats · {vt.features.filter((f) => !/seats/.test(f)).join(' · ')}
      </Txt>

      <Row justify="space-between" style={styles.priceRow}>
        <View>
          <Txt variant="h3">GH₵{vt.pricePerDay}<Txt variant="caption"> /day</Txt></Txt>
          <Txt variant="caption">or GH₵{vt.pricePerKm}/km in town</Txt>
        </View>
        <Button title="Hire" size="sm" full={false} variant={item.available ? 'dark' : 'secondary'} disabled={!item.available} onPress={onBook} />
      </Row>
    </Card>
  );
}

export default function AvailableCarsScreen({ navigation }: any) {
  const { width, isTablet, isDesktop } = useResponsive();
  const [useCase, setUseCase] = useState('all');
  const [type, setType] = useState<string | null>(null);
  const cars = DEMO_FALLBACKS ? MOCK_DRIVERS : []; // TODO(upgrade): GET /cars/available

  const list = useMemo(() => {
    const match = USE_CASES.find((u) => u.id === useCase)!.match;
    return cars
      .filter((car) => {
        const vt = VEHICLE_TYPES.find((v) => v.id === car.vehicleTypeId);
        if (!vt) return false;
        return (match.length === 0 || match.some((m) => vt.suitable.includes(m))) && (!type || car.vehicleTypeId === type);
      })
      .sort((a, b) => Number(b.available) - Number(a.available));
  }, [useCase, type, cars]);

  const ready = list.filter((c) => c.available).length;
  const columns = isDesktop ? 3 : isTablet ? 2 : 1;
  const colWidth = columns === 1 ? '100%' : `${(100 - (columns - 1) * 2) / columns}%`;

  return (
    <Screen
      width="wide"
      header={<AppBar title="Available cars" subtitle={`${ready} ready near you`} onBack={() => navigation.goBack()} />}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {USE_CASES.map((u) => (
          <Chip key={u.id} label={u.label} selected={useCase === u.id} onPress={() => setUseCase(u.id)} />
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.chips, { marginTop: space.xs }]}>
        {VEHICLE_TYPES.map((v) => (
          <Chip key={v.id} icon={v.icon} label={v.name.split(' ')[0]} selected={type === v.id} onPress={() => setType(type === v.id ? null : v.id)} />
        ))}
      </ScrollView>

      {list.length === 0 ? (
        <EmptyState
          icon="car"
          title="No cars match"
          message={cars.length ? 'Try another filter.' : 'No vehicles are listed near you right now.'}
          action={type || useCase !== 'all' ? 'Clear filters' : undefined}
          onAction={() => { setType(null); setUseCase('all'); }}
        />
      ) : (
        <View style={[styles.grid, { gap: columns === 1 ? space.sm : width * 0.012 }]}>
          {list.map((item) => (
            <View key={item.id} style={{ width: colWidth as any }}>
              <CarCard item={item} onBook={() => navigation.navigate('Hire', { preselectedVehicle: item.vehicleTypeId })} />
            </View>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  art: { width: 80, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#F6F1E9' },
  chips: { gap: space.xs, paddingRight: space.lg },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: space.lg },
  card: { height: '100%' },
  swatch: { width: 10, height: 10, borderRadius: 5, borderWidth: 1 },
  plate: {
    alignSelf: 'flex-start', marginTop: space.sm, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6,
    borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.surfaceAlt,
  },
  driver: { marginTop: space.md, paddingTop: space.md, borderTopWidth: 1, borderTopColor: colors.border },
  priceRow: { marginTop: space.md, paddingTop: space.md, borderTopWidth: 1, borderTopColor: colors.border },
});
