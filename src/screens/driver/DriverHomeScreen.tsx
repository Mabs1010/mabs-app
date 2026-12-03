import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useAuthStore } from '../../store/authStore';
import { MOCK_RIDE_REQUESTS } from '../../utils/mockData';
import AnimatedAvatar from '../../components/AnimatedAvatar';
import { useFocusEffect } from '@react-navigation/native';
import { acceptRide, getAvailableRides, getDriverEarnings, getMe, setDriverOnline, uploadDriverDocument } from '../../services/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PENDING_DOCS_KEY } from './DriverRegisterScreen';
import { fromApiUser } from '../../store/authStore';
import { joinRide, sendDriverLocation, tokenRole, useSocketEvent } from '../../services/socket';
import { requestLocationPermission, warnLocationOnce, watchLocation } from '../../services/locationService';
import {
  Alert, AppBar, Badge, Button, Card, colors, EmptyState, Icon, IconName, IconTile, radius, Row, Screen, SectionHeader,
  space, Stat, Txt, useResponsive,
} from '../../ui';

export interface DriverRequest {
  id: string;
  riderName: string;
  riderRating: number;
  riderTrips?: number;
  time: string;
  price: number;
  distance: string;
  pickup: string;
  destination: string;
  vehicleType: string;
  pickupLat?: number; pickupLng?: number;
  destLat?: number; destLng?: number;
  phone?: string;
  live?: boolean;
}

const VEHICLE_NAMES: Record<string, string> = { saloon: 'Saloon', suv: 'SUV', pickup: 'Pickup', minivan: 'Minivan', bus: 'Mini bus' };

const ago = (iso?: string) => {
  if (!iso) return '';
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  return m < 1 ? 'just now' : `${m} min ago`;
};

const fromApiRequest = (r: any): DriverRequest => ({
  id: r.rideId,
  riderName: r.riderName ?? 'Rider',
  riderRating: Number(r.riderRating ?? 5),
  time: ago(r.createdAt),
  price: Math.round(Number(r.estimatedPrice ?? 0)),
  distance: r.awayKm != null ? `${r.awayKm} km away` : `${r.distanceKm ?? '?'} km trip`,
  pickup: r.pickupAddress ?? 'Pickup',
  destination: r.destAddress ?? 'Destination',
  vehicleType: VEHICLE_NAMES[r.vehicleType] ?? r.vehicleType,
  pickupLat: r.pickupLat, pickupLng: r.pickupLng, destLat: r.destLat, destLng: r.destLng,
  live: true,
});

function OnlineToggle({ online, onChange, busy }: { online: boolean; onChange: (v: boolean) => void; busy?: boolean }) {
  const x = useRef(new Animated.Value(online ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(x, { toValue: online ? 1 : 0, useNativeDriver: true, tension: 120, friction: 12 }).start();
  }, [online]);
  return (
    <Pressable onPress={() => !busy && onChange(!online)} accessibilityRole="switch" accessibilityState={{ checked: online, busy }}
      style={[styles.toggle, online && { backgroundColor: colors.success }, busy && { opacity: 0.6 }]}>
      <Animated.View style={[styles.knob, { transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, 30] }) }] }]} />
    </Pressable>
  );
}

function RequestCard({ req, onAccept, onDecline, accepting }: { req: DriverRequest; onAccept: () => void; onDecline: () => void; accepting?: boolean }) {
  return (
    <Card>
      <Row gap={space.sm}>
        <AnimatedAvatar name={req.riderName} size={44} />
        <View style={{ flex: 1 }}>
          <Txt variant="bodyStrong">{req.riderName}</Txt>
          <Row gap={4}>
            <Icon name="star" size={12} color={colors.star} fill />
            <Txt variant="caption">{req.riderRating.toFixed(1)}{req.riderTrips != null ? ` · ${req.riderTrips} trips` : ''} · {req.time}</Txt>
          </Row>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Txt variant="h2">GH₵{req.price}</Txt>
          <Txt variant="caption">{req.distance}</Txt>
        </View>
      </Row>
      <View style={styles.route}>
        <View style={styles.rail}>
          <View style={styles.railStart} /><View style={styles.railLine} /><View style={styles.railEnd} />
        </View>
        <View style={{ flex: 1, gap: space.sm }}>
          <Txt variant="small" color={colors.ink} numberOfLines={1}>{req.pickup}</Txt>
          <Txt variant="small" color={colors.ink} numberOfLines={1}>{req.destination}</Txt>
        </View>
        <Badge label={req.vehicleType} tone="neutral" />
      </View>
      <Row gap={space.xs} style={{ marginTop: space.md }}>
        <Button title="Decline" variant="secondary" size="md" onPress={onDecline} style={{ flex: 1 }} />
        <Button title="Accept" icon="check" size="md" onPress={onAccept} loading={accepting} style={{ flex: 2 }} />
      </Row>
    </Card>
  );
}

export default function DriverHomeScreen({ navigation }: any) {
  const { isTablet } = useResponsive();
  const user = useAuthStore((s) => s.user);
  const live = tokenRole() === 'driver';
  const [online, setOnline] = useState(false);
  const [busy, setBusy] = useState(false);
  const [accepting, setAccepting] = useState<string | null>(null);
  const [requests, setRequests] = useState<DriverRequest[]>(live ? [] : (MOCK_RIDE_REQUESTS as DriverRequest[]));
  const declined = useRef(new Set<string>());
  const [today, setToday] = useState<{ earnings: number; trips: number } | null>(null);
  const status = user?.applicationStatus ?? 'approved';
  const approved = !live || status === 'approved';

  // Photos picked on the application form are uploaded once the account exists.
  useEffect(() => {
    if (!live) return;
    AsyncStorage.getItem(PENDING_DOCS_KEY).then(async (raw) => {
      if (!raw) return;
      const docs = JSON.parse(raw) as Record<string, string>;
      const left: Record<string, string> = {};
      for (const [kind, uri] of Object.entries(docs)) {
        if (!uri) continue;
        try { await uploadDriverDocument(kind as any, uri); } catch { left[kind] = uri; }
      }
      if (Object.keys(left).length) await AsyncStorage.setItem(PENDING_DOCS_KEY, JSON.stringify(left));
      else await AsyncStorage.removeItem(PENDING_DOCS_KEY);
    }).catch(() => {});
  }, [live]);

  // Refresh application status and today's numbers whenever the tab is opened.
  useFocusEffect(useCallback(() => {
    if (!live) return;
    getMe().then((res) => {
      if (res.data?.driver) useAuthStore.getState().updateUser(fromApiUser(res.data.driver, 'driver'));
    }).catch(() => {});
    getDriverEarnings().then((res) => {
      const todayStr = new Date().toDateString();
      const trips = (res.data?.earnings ?? []).filter((e: any) => new Date(e.created_at).toDateString() === todayStr).length;
      setToday({ earnings: Number(res.data?.todayEarnings ?? 0), trips });
    }).catch(() => {});
  }, [live]));

  const loadQueue = useCallback(async () => {
    if (!live) return;
    try {
      const res = await getAvailableRides();
      setRequests((res.data?.rides ?? []).map(fromApiRequest).filter((r: DriverRequest) => !declined.current.has(r.id)));
    } catch { /* keep the current list */ }
  }, [live]);

  const toggleOnline = async (next: boolean) => {
    if (!live) { setOnline(next); return; }
    if (next && !approved) {
      Alert.alert('Not approved yet', status === 'rejected'
        ? 'Your application was not approved. Contact MABS support for details.'
        : "We're still reviewing your documents. You can go online once you're approved.");
      return;
    }
    setBusy(true);
    try {
      await setDriverOnline(next);
      setOnline(next);
      if (next) loadQueue();
    } catch (err: any) {
      Alert.alert(next ? "Couldn't go online" : "Couldn't go offline", err?.response?.data?.error ?? 'Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  // While online, stream GPS so the server can match you with nearby riders.
  useEffect(() => {
    if (!live || !online) return;
    let stop: (() => void) | null = null;
    let last = 0;
    requestLocationPermission().then((ok) => {
      if (!ok) { warnLocationOnce(() => Alert.alert('Location needed', 'Allow location access so riders can find you.')); return; }
      stop = watchLocation((c) => {
        if (Date.now() - last < 5000) return;
        last = Date.now();
        sendDriverLocation(c.latitude, c.longitude);
      });
    });
    const poll = setInterval(loadQueue, 30000); // safety net if a socket event is missed
    return () => { stop?.(); clearInterval(poll); };
  }, [live, online]);

  useSocketEvent('new_ride_request', () => { if (online) loadQueue(); }, live);
  useSocketEvent('ride_taken', ({ rideId }) => setRequests((p) => p.filter((r) => r.id !== rideId)), live);

  const accept = async (r: DriverRequest) => {
    if (!r.live) { navigation.navigate('DriverTrip', { request: r }); return; }
    setAccepting(r.id);
    try {
      const res = await acceptRide(r.id);
      const ride = res.data?.ride ?? {};
      joinRide(r.id);
      setRequests((p) => p.filter((x) => x.id !== r.id));
      navigation.navigate('DriverTrip', {
        request: {
          ...r,
          pickupLat: Number(ride.pickup_lat ?? r.pickupLat), pickupLng: Number(ride.pickup_lng ?? r.pickupLng),
          destLat: Number(ride.dest_lat ?? r.destLat), destLng: Number(ride.dest_lng ?? r.destLng),
        },
      });
    } catch (err: any) {
      Alert.alert("Couldn't accept", err?.response?.data?.error ?? 'This ride may have been taken. Try another.');
      loadQueue();
    } finally {
      setAccepting(null);
    }
  };

  const decline = (id: string) => {
    declined.current.add(id);
    setRequests((p) => p.filter((x) => x.id !== id));
  };


  return (
    <Screen
      width={isTablet ? 'wide' : 'content'}
      tabBarSpace
      header={<AppBar title={`Hi, ${user?.name?.split(' ')[0] ?? 'Driver'}`} subtitle={live ? 'Driver dashboard' : 'Driver dashboard · demo'} large />}>
      {live && status !== 'approved' ? (
        <Card variant={status === 'rejected' ? 'outline' : 'tinted'} style={{ marginBottom: space.md, flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' }}>
          <IconTile icon={status === 'rejected' ? 'x-circle' : 'clock'} tone={status === 'rejected' ? 'danger' : 'gold'} size={40} />
          <View style={{ flex: 1 }}>
            <Txt variant="bodyStrong">{status === 'rejected' ? 'Application not approved' : 'Application under review'}</Txt>
            <Txt variant="small">
              {status === 'rejected'
                ? user?.rejectionReason || 'Contact MABS support to find out more.'
                : "We're checking your ID, licence and vehicle. This usually takes 1–2 working days."}
            </Txt>
          </View>
        </Card>
      ) : null}
      <Card variant={online ? 'default' : 'dark'} style={styles.status}>
        <View style={{ flex: 1 }}>
          <Row gap={space.xs}>
            <View style={[styles.statusDot, { backgroundColor: online ? colors.success : colors.onDarkMuted }]} />
            <Txt variant="overline" color={online ? colors.success : colors.onDarkMuted}>{online ? 'Online' : 'Offline'}</Txt>
          </Row>
          <Txt variant="h2" color={online ? colors.ink : colors.onDark} style={{ marginTop: 4 }}>
            {online ? 'Looking for riders' : 'Go online to get trips'}
          </Txt>
        </View>
        <OnlineToggle online={online} onChange={toggleOnline} busy={busy} />
      </Card>

      <Row gap={space.xs} align="stretch" style={{ marginTop: space.md }}>
        <Stat label="Today" value={live ? (today ? `GH₵${Math.round(today.earnings)}` : '—') : 'GH₵320'} />
        <Stat label="Trips today" value={live ? (today ? String(today.trips) : '—') : '8'} />
        <Stat label="Rating" value={(user?.rating ?? 4.8).toFixed(1)} />
      </Row>


      <SectionHeader title={online ? `Requests (${requests.length})` : 'Requests'} action={online && live ? 'Refresh' : undefined} onAction={loadQueue} />
      {!online ? (
        <EmptyState icon="moon" title="You're offline" message="Turn on online mode to start receiving ride requests nearby."
          action="Go online" onAction={() => toggleOnline(true)} />
      ) : requests.length === 0 ? (
        <EmptyState icon="clock" title="Waiting for requests" message="New trips near you will appear here automatically." />
      ) : (
        <View style={[{ gap: space.sm }, isTablet && styles.grid]}>
          {requests.map((r) => (
            <View key={r.id} style={isTablet ? { width: '48.5%' } : undefined}>
              <RequestCard req={r} accepting={accepting === r.id} onAccept={() => accept(r)} onDecline={() => decline(r.id)} />
            </View>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  status: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  toggle: { width: 64, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.18)', padding: 3, justifyContent: 'center' },
  knob: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.white },
  navRow: { flexDirection: 'row', gap: space.xs, marginTop: space.md },
  navItem: {
    flex: 1, alignItems: 'center', gap: space.xs, paddingVertical: space.md, borderRadius: radius.lg,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  route: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.md, paddingTop: space.md, borderTopWidth: 1, borderTopColor: colors.border },
  rail: { alignItems: 'center', alignSelf: 'stretch', paddingVertical: 5 },
  railStart: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.gold },
  railLine: { flex: 1, width: 2, backgroundColor: colors.border, marginVertical: 3 },
  railEnd: { width: 9, height: 9, borderRadius: 2, backgroundColor: colors.espresso },
});
