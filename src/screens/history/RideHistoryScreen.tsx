import React, { useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { cancelHireBooking, cancelRide, getHireBookings, getRideHistory, getScheduledRides } from '../../services/api';
import { cancelFee, hoursUntil } from '../../utils/hirePolicy';
import { resumeRide } from '../../services/rides';
import { useAuthStore } from '../../store/authStore';
import { isLiveSession } from '../../services/socket';
import { VEHICLE_TYPES } from '../../utils/constants';
import { MOCK_RIDE_HISTORY } from '../../utils/mockData';
import AnimatedAvatar from '../../components/AnimatedAvatar';
import { DEMO_FALLBACKS } from '../../utils/devMode';
import {
  Alert, AppBar, Badge, Button, Card, colors, EmptyState, FadeIn, Icon, IconTile, Row, Screen, SectionHeader, Segmented, SkeletonRow, space, Stars, Stat, Txt, useResponsive,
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

const ACTIVE_STATUSES = ['searching', 'driver_found', 'driver_arriving', 'in_ride'];

function RideCard({ item, onRebook, onTrack }: { item: HistoryRide; onRebook: () => void; onTrack?: () => void }) {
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
        {onTrack && ACTIVE_STATUSES.includes(item.status)
          ? <Button title="Track" icon="navigation" variant="dark" size="sm" full={false} onPress={onTrack} />
          : <Button title="Rebook" icon="refresh" variant="secondary" size="sm" full={false} onPress={onRebook} />}
      </Row>
    </Card>
  );
}

interface HireItem {
  id: string; from: string; to: string; vehicleType: string; startDate: string; startTime: string;
  days: number; tripMode: string; price: number; status: string;
  dayRate: number; cancellationFee: number; lateDays: number; lateFee: number;
}

const fromApiHire = (b: any): HireItem => ({
  id: b.id,
  from: (b.pickup_address ?? '').split(',')[0] || '—',
  to: (b.destination_address ?? b.dest_address ?? '').split(',')[0] || '—',
  vehicleType: b.vehicle_type,
  startDate: b.start_date,
  startTime: (b.start_time ?? '').slice(0, 5),
  days: Number(b.days ?? 1),
  tripMode: b.trip_mode ?? 'short',
  price: Number(b.final_price ?? b.estimated_price ?? 0),
  status: b.status ?? 'pending',
  dayRate: Number(b.day_rate) || Math.round(Number(b.estimated_price ?? 0) / (b.trip_mode === 'long' ? Math.max(1, Number(b.days ?? 1)) : 1)),
  cancellationFee: Number(b.cancellation_fee ?? 0),
  lateDays: Number(b.late_days ?? 0),
  lateFee: Number(b.late_fee ?? 0),
});

const DEMO_HIRES: HireItem[] = [
  { id: 'hb1', from: 'Accra', to: 'Kumasi', vehicleType: 'suv', startDate: new Date(Date.now() + 3 * 86400e3).toISOString().slice(0, 10), startTime: '07:00', days: 2, tripMode: 'long', price: 1100, status: 'confirmed', dayRate: 550, cancellationFee: 0, lateDays: 0, lateFee: 0 },
  { id: 'hb2', from: 'Accra', to: 'Cape Coast', vehicleType: 'minivan', startDate: new Date(Date.now() - 12 * 86400e3).toISOString().slice(0, 10), startTime: '06:30', days: 1, tripMode: 'short', price: 650, status: 'completed', dayRate: 650, cancellationFee: 0, lateDays: 0, lateFee: 0 },
];

const HIRE_STATUS: Record<string, { label: string; tone: 'success' | 'danger' | 'info' | 'warning' | 'neutral' }> = {
  pending: { label: 'Awaiting driver', tone: 'warning' },
  confirmed: { label: 'Confirmed', tone: 'success' },
  in_progress: { label: 'On the road', tone: 'info' },
  completed: { label: 'Completed', tone: 'neutral' },
  cancelled: { label: 'Cancelled', tone: 'danger' },
};

function HireCard({ item, onCancel }: { item: HireItem; onCancel: () => void }) {
  const st = HIRE_STATUS[item.status] ?? { label: item.status, tone: 'neutral' as const };
  const vt = VEHICLE_TYPES.find((v) => v.id === item.vehicleType);
  const date = item.startDate ? new Date(item.startDate).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }) : '';
  // Once the pickup time has passed the hire has started: changes go through support.
  const cancellable = (item.status === 'pending' || item.status === 'confirmed') && (hoursUntil(item.startDate, item.startTime) ?? 1) > 0;
  return (
    <Card>
      <Row justify="space-between" align="flex-start">
        <Txt variant="caption">{date}{item.startTime ? ` · ${item.startTime}` : ''}</Txt>
        <Badge label={st.label} tone={st.tone} />
      </Row>
      <Row gap={space.xs} style={{ marginTop: space.md }}>
        <Txt variant="h3" style={{ flexShrink: 1 }} numberOfLines={1}>{item.from}</Txt>
        <Icon name="forward" size={16} color={colors.muted} />
        <Txt variant="h3" style={{ flexShrink: 1 }} numberOfLines={1}>{item.to}</Txt>
      </Row>
      <Txt variant="small" style={{ marginTop: 2 }}>
        {vt?.name ?? item.vehicleType} · {item.tripMode === 'long' ? `${item.days} ${item.days === 1 ? 'day' : 'days'}` : 'Same-day'}
      </Txt>
      {item.lateFee > 0 ? (
        <Txt variant="small" color={colors.warning} style={{ marginTop: 2 }}>
          Returned {item.lateDays} {item.lateDays === 1 ? 'day' : 'days'} late · GH₵{Math.round(item.lateFee)} added
        </Txt>
      ) : null}
      {item.status === 'cancelled' && item.cancellationFee > 0 ? (
        <Txt variant="small" color={colors.warning} style={{ marginTop: 2 }}>
          Late cancellation fee GH₵{Math.round(item.cancellationFee)}
        </Txt>
      ) : null}
      <Row justify="space-between" style={styles.footer}>
        <Txt variant="h3">GH₵{Math.round(item.status === 'cancelled' ? item.cancellationFee : item.price).toLocaleString()}</Txt>
        {cancellable ? <Button title="Cancel" variant="secondary" size="sm" full={false} onPress={onCancel} /> : null}
      </Row>
    </Card>
  );
}

export default function RideHistoryScreen({ navigation }: any) {
  const isDriver = useAuthStore((s) => s.user?.role === 'driver');
  const [tab, setTab] = useState<'rides' | 'hire'>('rides');
  const [hires, setHires] = useState<HireItem[]>(DEMO_FALLBACKS && !isLiveSession() ? DEMO_HIRES : []);
  const loadHires = () =>
    getHireBookings()
      .then((res) => setHires((res.data?.bookings ?? []).map(fromApiHire)))
      .catch(() => { /* keep current */ });
  useEffect(() => { if (tab === 'hire' && isLiveSession()) loadHires(); }, [tab]);

  // Free until 24 h before pickup; after that the fee is shown before the
  // customer confirms, and the server only charges it if they accept.
  const doCancel = async (h: HireItem, acceptFee: boolean) => {
    if (isLiveSession()) {
      try { await cancelHireBooking(h.id, acceptFee); } catch (err: any) {
        const data = err?.response?.data;
        if (data?.code === 'CANCEL_FEE') { confirmCancel(h, Number(data.fee)); return; }
        Alert.alert("Couldn't cancel", data?.error ?? 'Please try again.'); return;
      }
    }
    const fee = acceptFee ? cancelFee(h.dayRate, h.startDate, h.startTime) : 0;
    setHires((p) => p.map((x) => (x.id === h.id ? { ...x, status: 'cancelled', cancellationFee: fee } : x)));
  };
  const confirmCancel = (h: HireItem, fee: number) => {
    Alert.alert(
      'Cancel this hire?',
      fee > 0
        ? `${h.from} to ${h.to}\n\nPickup is less than 24 hours away, so cancelling now costs GH₵${fee} (one day's rate).`
        : `${h.from} to ${h.to}\n\nCancelling now is free.`,
      [
        { text: 'Keep booking', style: 'cancel' },
        { text: fee > 0 ? `Cancel · GH₵${fee}` : 'Cancel hire', style: 'destructive', onPress: () => doCancel(h, fee > 0) },
      ],
    );
  };
  const cancelHire = (h: HireItem) => confirmCancel(h, cancelFee(h.dayRate, h.startDate, h.startTime));

  const { isTablet } = useResponsive();
  const [rides, setRides] = useState<HistoryRide[]>(DEMO_FALLBACKS && !isLiveSession() ? MOCK_RIDE_HISTORY : []);
  const [filter, setFilter] = useState<'all' | 'completed' | 'cancelled'>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [upcoming, setUpcoming] = useState<any[]>([]);
  // Placeholders until the first load, instead of flashing "No trips yet".
  const [loading, setLoading] = useState(isLiveSession());

  const load = () => Promise.all([
    getRideHistory()
      .then((res) => setRides((res.data?.rides ?? []).map(fromApiRide)))
      .catch(() => { /* keep demo data in dev / empty list in release */ }),
    isDriver ? Promise.resolve() : getScheduledRides().then((res) => setUpcoming(res.data?.rides ?? [])).catch(() => {}),
  ]);

  const cancelScheduled = (r: any) => {
    Alert.alert('Cancel scheduled ride?', (r.dest_address ?? '').split(',')[0], [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Cancel ride', style: 'destructive', onPress: async () => {
          try { await cancelRide(r.id); setUpcoming((p) => p.filter((x) => x.id !== r.id)); } catch (err: any) {
            Alert.alert("Couldn't cancel", err?.response?.data?.error ?? 'Please try again.');
          }
        },
      },
    ]);
  };

  const track = async (id: string) => {
    if (!(await resumeRide(id))) Alert.alert('Ride ended', 'This ride is no longer active.');
  };

  useEffect(() => { load().finally(() => setLoading(false)); }, []);

  const completed = rides.filter((r) => r.status === 'completed');
  const totalSpent = completed.reduce((s, r) => s + r.amount, 0);
  const rated = completed.filter((r) => r.rating);
  const avgRating = rated.length ? (rated.reduce((s, r) => s + r.rating, 0) / rated.length).toFixed(1) : '—';
  const shown = filter === 'all' ? rides : rides.filter((r) => r.status === filter);

  return (
    <Screen
      tabBarSpace
      header={<AppBar title="Your trips" large />}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await (tab === 'hire' ? loadHires() : load()); setRefreshing(false); }} tintColor={colors.gold} />}>
      {!isDriver ? (
        <View style={{ marginBottom: space.lg }}>
          <Segmented options={[{ value: 'rides', label: 'Rides' }, { value: 'hire', label: 'Vehicle hire' }]} value={tab} onChange={setTab} />
        </View>
      ) : null}
      {tab === 'hire' ? (
        hires.length ? (
          <View style={[{ gap: space.sm }, isTablet && styles.grid]}>
            {hires.map((h) => (
              <View key={h.id} style={isTablet ? { width: '48.5%' } : undefined}>
                <HireCard item={h} onCancel={() => cancelHire(h)} />
              </View>
            ))}
          </View>
        ) : (
          <EmptyState icon="route" title="No hire bookings" message="Book a vehicle for intercity or multi-day trips." action="Hire a vehicle" onAction={() => navigation.navigate('Hire')} />
        )
      ) : (<>
      {upcoming.length ? (
        <View style={{ marginBottom: space.lg, gap: space.xs }}>
          <SectionHeader title="Upcoming" style={{ marginTop: 0 }} />
          {upcoming.map((r) => (
            <Card key={r.id} variant="tinted" style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md }}>
              <IconTile icon="calendar" tone="gold" size={42} />
              <View style={{ flex: 1 }}>
                <Txt variant="bodyStrong" numberOfLines={1}>{(r.dest_address ?? '').split(',')[0]}</Txt>
                <Txt variant="caption" numberOfLines={1}>
                  {new Date(r.scheduled_for).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  {' · '}GH₵{Math.round(Number(r.estimated_price ?? 0))}
                </Txt>
              </View>
              <Button title="Cancel" variant="secondary" size="sm" full={false} onPress={() => cancelScheduled(r)} />
            </Card>
          ))}
        </View>
      ) : null}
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

      {loading && rides.length === 0 ? (
        <View style={styles.list}>{[0, 1, 2, 3].map((i) => <SkeletonRow key={i} />)}</View>
      ) : shown.length === 0 ? (
        <EmptyState
          icon="route"
          title={rides.length ? 'Nothing here' : 'No trips yet'}
          message={rides.length ? 'No trips match this filter.' : 'Your rides and hires will show up here.'}
          action={rides.length ? undefined : 'Book a ride'}
          onAction={() => navigation.navigate('BookRide')}
        />
      ) : (
        <View style={[styles.list, isTablet && styles.grid]}>
          {shown.map((item, i) => (
            <FadeIn key={item.id} index={Math.min(i, 8)} style={isTablet ? { width: '48.5%' } : undefined}>
              <RideCard item={item} onRebook={() => navigation.navigate('BookRide', { rebook: item })}
                onTrack={isDriver ? undefined : () => track(item.id)} />
            </FadeIn>
          ))}
        </View>
      )}
      </>)}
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
