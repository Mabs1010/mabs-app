import React, { useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { getRideHistory } from '../../services/api';
import { MOCK_RIDE_HISTORY } from '../../utils/mockData';
import AnimatedAvatar from '../../components/AnimatedAvatar';
import { DEMO_FALLBACKS } from '../../utils/devMode';
import {
  AppBar, Badge, Button, Card, colors, EmptyState, Row, Screen, Segmented, space, Stars, Stat, Txt, useResponsive,
} from '../../ui';

type HistoryRide = typeof MOCK_RIDE_HISTORY[number];

/**
 * The API returns raw ride rows (pickup_address, final_price, drivers.name, …)
 * but the cards read from/to/amount/driver/rating.
 */
const fromApiRide = (r: any): HistoryRide => ({
  id: r.id,
  from: r.pickup_address ?? '—',
  to: r.dest_address ?? '—',
  date: r.created_at ? new Date(r.created_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '',
  amount: Number(r.final_price ?? r.estimated_price ?? 0),
  status: r.status,
  driver: r.drivers?.name ?? '—',
  rating: Number(r.rider_rating ?? 0),
});

const STATUS: Record<string, { label: string; tone: 'success' | 'danger' | 'info' }> = {
  completed: { label: 'Completed', tone: 'success' },
  cancelled: { label: 'Cancelled', tone: 'danger' },
};

function RideCard({ item, onRebook }: { item: HistoryRide; onRebook: () => void }) {
  const status = STATUS[item.status] ?? { label: 'In progress', tone: 'info' as const };
  const done = item.status === 'completed';
  return (
    <Card>
      <Row justify="space-between" align="flex-start">
        <Txt variant="caption">{item.date}</Txt>
        <Badge label={status.label} tone={status.tone} />
      </Row>

      <View style={styles.route}>
        <View style={styles.rail}>
          <View style={styles.railStart} />
          <View style={styles.railLine} />
          <View style={styles.railEnd} />
        </View>
        <View style={{ flex: 1, gap: space.sm }}>
          <Txt variant="bodyStrong" numberOfLines={1}>{item.from}</Txt>
          <Txt variant="bodyStrong" numberOfLines={1}>{item.to}</Txt>
        </View>
        <Txt variant="h3" color={done ? colors.ink : colors.muted} style={!done && { textDecorationLine: 'line-through' }}>GH₵{item.amount}</Txt>
      </View>

      <Row justify="space-between" style={styles.footer}>
        {done && item.driver !== '—' ? (
          <Row gap={space.xs} style={{ flex: 1 }}>
            <AnimatedAvatar name={item.driver} size={28} />
            <View>
              <Txt variant="smallStrong" numberOfLines={1}>{item.driver}</Txt>
              {item.rating ? <Stars rating={item.rating} size={11} /> : <Txt variant="caption">Not rated</Txt>}
            </View>
          </Row>
        ) : <View style={{ flex: 1 }} />}
        <Button title="Rebook" icon="refresh" variant="secondary" size="sm" full={false} onPress={onRebook} />
      </Row>
    </Card>
  );
}

export default function RideHistoryScreen({ navigation }: any) {
  const { isTablet } = useResponsive();
  const [rides, setRides] = useState<HistoryRide[]>(DEMO_FALLBACKS ? MOCK_RIDE_HISTORY : []);
  const [filter, setFilter] = useState<'all' | 'completed' | 'cancelled'>('all');
  const [refreshing, setRefreshing] = useState(false);

  const load = () =>
    getRideHistory()
      .then((res) => setRides((res.data?.rides ?? []).map(fromApiRide)))
      .catch(() => { /* keep demo data in dev / empty list in release */ });

  useEffect(() => { load(); }, []);

  const completed = rides.filter((r) => r.status === 'completed');
  const totalSpent = completed.reduce((s, r) => s + r.amount, 0);
  const rated = completed.filter((r) => r.rating);
  const avgRating = rated.length ? (rated.reduce((s, r) => s + r.rating, 0) / rated.length).toFixed(1) : '—';
  const shown = filter === 'all' ? rides : rides.filter((r) => r.status === filter);

  return (
    <Screen
      tabBarSpace
      header={<AppBar title="Your trips" large />}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={colors.gold} />}>
      <Row gap={space.xs} align="stretch">
        <Stat label="Trips" value={String(completed.length)} />
        <Stat label="Spent" value={`GH₵${totalSpent}`} />
        <Stat label="You rated" value={String(avgRating)} />
      </Row>

      <View style={{ marginTop: space.lg }}>
        <Segmented
          options={[{ value: 'all', label: 'All' }, { value: 'completed', label: 'Completed' }, { value: 'cancelled', label: 'Cancelled' }]}
          value={filter}
          onChange={setFilter}
        />
      </View>

      {shown.length === 0 ? (
        <EmptyState
          icon="route"
          title={rides.length ? 'Nothing here' : 'No trips yet'}
          message={rides.length ? 'No trips match this filter.' : 'Your rides and hires will show up here.'}
          action={rides.length ? undefined : 'Book a ride'}
          onAction={() => navigation.navigate('BookRide')}
        />
      ) : (
        <View style={[styles.list, isTablet && styles.grid]}>
          {shown.map((item) => (
            <View key={item.id} style={isTablet ? { width: '48.5%' } : undefined}>
              <RideCard item={item} onRebook={() => navigation.navigate('BookRide', { rebook: item })} />
            </View>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.sm, marginTop: space.lg },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  route: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.md },
  rail: { alignItems: 'center', alignSelf: 'stretch', paddingVertical: 6 },
  railStart: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.gold },
  railLine: { flex: 1, width: 2, backgroundColor: colors.border, marginVertical: 3 },
  railEnd: { width: 9, height: 9, borderRadius: 2, backgroundColor: colors.espresso },
  footer: { marginTop: space.md, paddingTop: space.md, borderTopWidth: 1, borderTopColor: colors.border },
});
