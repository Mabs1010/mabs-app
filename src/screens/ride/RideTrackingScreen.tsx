import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Linking, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  SafeMapView as MapView, SafeMarker as Marker,
  SafePolyline as Polyline, PROVIDER_GOOGLE,
} from '../../components/MapViewWrapper';
import { fromApiDriver, useRideStore } from '../../store/rideStore';
import { useChatStore } from '../../store/chatStore';
import { cancelRide, getRide } from '../../services/api';
import { isLiveSession, joinRide, leaveRide, useSocketEvent, useSocketStatus } from '../../services/socket';
import { routeBetween } from '../../services/geo';
import { sendRideNotification } from '../../services/notificationService';
import { haversineKm } from '../../utils/pricing';
import AnimatedAvatar from '../../components/AnimatedAvatar';
import {
  Alert, Badge, Button, colors, Icon, IconButton, radius, Row, shadow, space, Txt, useResponsive,
} from '../../ui';
import { useT } from '../../i18n';

const MAP_PROVIDER = Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined;

/** App-side phases. (Backend: driver_found = on the way, driver_arriving = at pickup.) */
type Phase = 'searching' | 'arriving' | 'here' | 'in_ride' | 'completed';

const PHASE_FROM_STATUS: Record<string, Phase> = {
  searching: 'searching', driver_found: 'arriving', driver_arriving: 'here', in_ride: 'in_ride', completed: 'completed',
};

const STEPS: Phase[] = ['arriving', 'here', 'in_ride'];

// ── Demo (no backend) ────────────────────────────────────────────────────────
const DEMO_DRIVER = {
  id: 'd1', name: 'Kofi Asante', phone: '+233201234567', rating: 4.8, photo: '',
  vehicleMake: 'Toyota', vehicleModel: 'Corolla', vehicleColor: 'White', plateNumber: 'GR-1234-22',
  latitude: 5.605, longitude: -0.187,
};
const demoPath = (t: { latitude: number; longitude: number }) => [0.004, 0.003, 0.002, 0.001, 0].map((k, i) => ({
  latitude: t.latitude + k, longitude: t.longitude - 0.003 + i * 0.00075,
}));

// ── Bits ─────────────────────────────────────────────────────────────────────
function CarMarker({ heading }: { heading?: number | null }) {
  return (
    <View style={[styles.carMarker, heading != null && { transform: [{ rotate: `${heading}deg` }] }]}>
      <Icon name="navigation" size={15} color={colors.gold} strokeWidth={2.4} />
    </View>
  );
}

function Pulse({ size = 10, color = colors.success }: { size?: number; color?: string }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(v, { toValue: 1, duration: 1400, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, []);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={{
        position: 'absolute', width: size, height: size, borderRadius: size / 2, backgroundColor: color,
        opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.6, 0] }),
        transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 2.6] }) }],
      }} />
      <View style={{ width: size * 0.8, height: size * 0.8, borderRadius: size, backgroundColor: color }} />
    </View>
  );
}

function SearchRadar() {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(v, { toValue: 1, duration: 2200, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, []);
  return (
    <View style={styles.radar} pointerEvents="none">
      {[0, 0.33, 0.66].map((o) => {
        const p = Animated.modulo(Animated.add(v, o), 1);
        return (
          <Animated.View key={o} style={[styles.radarRing, {
            opacity: p.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] }),
            transform: [{ scale: p.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) }],
          }]} />
        );
      })}
      <View style={styles.radarCore}><View style={styles.pickupCore} /></View>
    </View>
  );
}

function CompletedScreen({ navigation, driverName, fare }: { navigation: any; driverName: string; fare?: number }) {
  const insets = useSafeAreaInsets();
  const pop = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.spring(pop, { toValue: 1, useNativeDriver: true, tension: 70, friction: 7 }).start(); }, []);
  return (
    <View style={[styles.done, { paddingTop: insets.top + space.xxxl, paddingBottom: insets.bottom + space.xl }]}>
      <View style={styles.doneInner}>
        <Animated.View style={[styles.doneBadge, { transform: [{ scale: pop }] }]}>
          <Icon name="flag" size={36} color={colors.espresso} strokeWidth={2.4} />
        </Animated.View>
        <Txt variant="overline" color={colors.gold} align="center" style={{ marginTop: space.xl }}>Trip complete</Txt>
        <Txt variant="display" color={colors.onDark} align="center" style={{ marginTop: space.xs }}>You've arrived</Txt>
        {fare ? <Txt variant="h2" color={colors.gold} align="center" style={{ marginTop: space.md }}>GH₵{fare}</Txt> : null}
        <Txt variant="body" color={colors.onDarkSoft} align="center" style={{ marginTop: space.sm }}>
          Thanks for riding with MABS. How was {driverName.split(' ')[0]}?
        </Txt>
      </View>
      <View style={styles.doneInner}>
        {/* Rating needs the driver, fare and rideId; it resets the ride when done. */}
        <Button title="Rate your trip" icon="star" onPress={() => navigation.replace('Rating')} />
      </View>
    </View>
  );
}

// ── Main ─────────────────────────────────────────────────────────────────────
export default function RideTrackingScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const t = useT();
  const { isDesktop, height } = useResponsive();
  const {
    pickup, destination, rideId, driver, driverLocation, estimatedPrice,
    setDriver, setStatus, setDriverLocation, setEstimates,
  } = useRideStore();
  const tripRoute = useRideStore((s) => s.route);
  const live = !!rideId && isLiveSession();
  const socketStatus = useSocketStatus((s) => s.status);
  const unread = useChatStore((s) => (rideId ? s.unread[rideId] ?? 0 : 0));

  const [phase, setPhase] = useState<Phase>(live ? 'searching' : 'arriving');
  const [notice, setNotice] = useState<string | null>(null);
  const [searchStarted] = useState(Date.now());
  const [now, setNow] = useState(Date.now());
  const [leg, setLeg] = useState<{ points: { latitude: number; longitude: number }[]; durationMin: number; from: { latitude: number; longitude: number } } | null>(null);
  const [fare, setFare] = useState<number | undefined>(undefined);
  const sheetIn = useRef(new Animated.Value(0)).current;

  const go = (p: Phase) => {
    setPhase(p);
    setStatus(p === 'searching' ? 'searching' : p === 'arriving' ? 'driver_found' : p === 'here' ? 'driver_arriving' : p === 'in_ride' ? 'in_ride' : 'completed');
  };

  useEffect(() => {
    Animated.spring(sheetIn, { toValue: 1, useNativeDriver: true, tension: 55, friction: 10 }).start();
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, []);

  // ── Live mode: join the ride room and load current state ──
  const applyRide = (ride: any) => {
    if (!ride) return;
    if (ride.drivers) {
      const d = fromApiDriver(ride.drivers);
      setDriver(d);
      if (d.latitude && d.longitude && !useRideStore.getState().driverLocation) {
        setDriverLocation({ latitude: d.latitude, longitude: d.longitude, at: Date.now() });
      }
    }
    if (ride.final_price) setFare(Number(ride.final_price));
    if (ride.status === 'cancelled') { finishCancelled('This ride was cancelled.'); return; }
    const p = PHASE_FROM_STATUS[ride.status];
    if (p) go(p);
  };

  useEffect(() => {
    if (!live || !rideId) return;
    joinRide(rideId);
    getRide(rideId).then((res) => applyRide(res.data?.ride)).catch(() => { /* socket snapshot will follow */ });
    return () => { /* stay joined while the ride is active; left on finish */ };
  }, [live, rideId]);

  useSocketEvent('ride_snapshot', (snap) => { if (snap?.id === rideId) applyRide(snap); }, live);
  useSocketEvent('driver_assigned', ({ driver: d, rideId: id }) => {
    if (id !== rideId) return;
    setDriver(fromApiDriver(d));
    setNotice(null);
    go('arriving');
    sendRideNotification('driver_found');
  }, live);
  useSocketEvent('driver_location', ({ lat, lng, heading, at }) => {
    setDriverLocation({ latitude: lat, longitude: lng, heading, at: at ?? Date.now() });
  }, live);
  useSocketEvent('driver_arrived', ({ rideId: id }) => {
    if (id !== rideId) return;
    go('here');
    sendRideNotification('driver_arriving');
  }, live);
  useSocketEvent('ride_started', ({ rideId: id }) => {
    if (id !== rideId) return;
    go('in_ride');
    sendRideNotification('in_ride');
  }, live);
  useSocketEvent('ride_completed', ({ rideId: id, finalPrice }) => {
    if (id !== rideId) return;
    if (finalPrice) { setFare(Number(finalPrice)); setEstimates(Number(finalPrice), useRideStore.getState().estimatedTime); }
    go('completed');
    leaveRide(id);
    sendRideNotification('completed');
  }, live);
  useSocketEvent('driver_cancelled', ({ rideId: id }) => {
    if (id !== rideId) return;
    // The server puts the ride back in the queue for another driver.
    setDriver(null);
    setDriverLocation(null);
    setLeg(null);
    setNotice('Your driver had to cancel. Finding you another one…');
    go('searching');
  }, live);
  useSocketEvent('ride_cancelled', ({ rideId: id }) => {
    if (id === rideId) finishCancelled('This ride was cancelled.');
  }, live);

  function finishCancelled(message?: string) {
    if (rideId) leaveRide(rideId);
    useRideStore.getState().resetRide();
    navigation.navigate('MainTabs', undefined, { pop: true });
    if (message) Alert.alert('Ride cancelled', message);
  }

  // ── Demo mode: simulate the driver so the flow can be clicked through ──
  useEffect(() => {
    if (live) return;
    const target = pickup ?? { latitude: 5.6037, longitude: -0.187 };
    const path = demoPath(target);
    setDriver(DEMO_DRIVER);
    setStatus('driver_found');
    sendRideNotification('driver_found');
    let i = 0;
    setDriverLocation({ ...path[0], at: Date.now() });
    const mover = setInterval(() => {
      i += 1;
      if (i < path.length) setDriverLocation({ ...path[i], at: Date.now() });
      else clearInterval(mover);
    }, 1500);
    const t0 = setTimeout(() => go('here'), 7500);
    const t1 = setTimeout(() => { go('in_ride'); sendRideNotification('in_ride'); }, 12000);
    const t2 = setTimeout(() => { go('completed'); sendRideNotification('completed'); }, 25000);
    return () => { clearInterval(mover); clearTimeout(t0); clearTimeout(t1); clearTimeout(t2); };
  }, [live]);

  // ── ETA: route from the driver to the next stop, refreshed as they move ──
  const target = phase === 'in_ride' ? destination : pickup;
  useEffect(() => {
    if (!driverLocation || !target || (phase !== 'arriving' && phase !== 'in_ride')) return;
    const moved = leg ? haversineKm(leg.from, driverLocation) : Infinity;
    if (moved < 0.3 && leg) return; // re-route after ~300 m
    let cancelled = false;
    routeBetween(driverLocation, target).then((r) => {
      if (!cancelled) setLeg({ points: r.points, durationMin: r.durationMin, from: driverLocation });
    });
    return () => { cancelled = true; };
  }, [driverLocation?.latitude, driverLocation?.longitude, phase, target?.latitude]);

  const handleCancel = () => {
    Alert.alert('Cancel this ride?', phase === 'searching' ? "We'll stop looking for a driver." : 'Your driver is already on the way.', [
      { text: 'Keep ride', style: 'cancel' },
      {
        text: 'Cancel ride', style: 'destructive', onPress: async () => {
          if (rideId) {
            try {
              await cancelRide(rideId);
            } catch (err: any) {
              Alert.alert('Could not cancel', err?.response?.data?.error ?? 'Please try again.');
              return;
            }
          }
          finishCancelled();
        },
      },
    ]);
  };

  const callDriver = () => {
    if (!driver?.phone) return;
    Linking.openURL(`tel:${driver.phone}`).catch(() => Alert.alert('Call your driver', driver.phone));
  };

  // ── Derived display values ──
  const center = pickup ?? { latitude: 5.6037, longitude: -0.187 };
  const etaMin = leg ? Math.max(1, Math.round(leg.durationMin - (now - (driverLocation?.at ?? now)) / 60000)) : null;
  const searchingFor = Math.floor((now - searchStarted) / 1000);
  const stale = !!driverLocation && live && now - driverLocation.at > 45000;
  const stepIdx = STEPS.indexOf(phase);

  const fitPoints = useMemo(() => {
    const pts: { latitude: number; longitude: number }[] = [];
    if (phase === 'searching') return undefined;
    if (driverLocation) pts.push(driverLocation);
    if (phase === 'in_ride' && destination) pts.push(destination);
    else if (pickup) pts.push(pickup);
    return pts.length > 1 ? pts : undefined;
  }, [phase, driverLocation?.latitude, driverLocation?.longitude, destination, pickup]);

  if (phase === 'completed') {
    return <CompletedScreen navigation={navigation} driverName={driver?.name ?? 'your driver'} fare={fare ?? estimatedPrice} />;
  }

  const title =
    phase === 'searching' ? t('trip.finding') :
    phase === 'arriving' ? (etaMin ? t('trip.arrivingIn', { n: etaMin }) : t('trip.onTheWay')) :
    phase === 'here' ? t('trip.here') :
    etaMin ? t('trip.toDestination', { n: etaMin }) : t('trip.enjoy');

  const subtitle =
    phase === 'searching' ? `Matching you with a nearby driver · ${Math.floor(searchingFor / 60)}:${String(searchingFor % 60).padStart(2, '0')}` :
    phase === 'arriving' ? t('trip.meetAt', { place: pickup?.address ?? 'your pickup point' }) :
    phase === 'here' ? t('trip.lookFor', { car: `${[driver?.vehicleColor, driver?.vehicleMake, driver?.vehicleModel].filter(Boolean).join(' ') || 'your car'}${driver?.plateNumber ? ` · ${driver.plateNumber}` : ''}` }) :
    t('trip.headingTo', { place: destination?.address?.split(',')[0] ?? 'your destination' });

  const map = (
    <MapView
      provider={MAP_PROVIDER}
      style={StyleSheet.absoluteFill}
      region={{ ...center, latitudeDelta: 0.012, longitudeDelta: 0.012 }}
      fitTo={fitPoints}
      centerOffsetY={isDesktop ? 0 : -Math.min(210, height * 0.25)}>
      {phase === 'in_ride' && tripRoute?.points?.length && !leg ? (
        <Polyline coordinates={tripRoute.points} strokeColor={colors.espresso} strokeWidth={4} />
      ) : null}
      {leg && (phase === 'arriving' || phase === 'in_ride') ? (
        <Polyline coordinates={leg.points} strokeColor={phase === 'in_ride' ? colors.espresso : colors.gold} strokeWidth={4} />
      ) : null}
      {pickup && phase !== 'in_ride' && phase !== 'searching' ? (
        <Marker coordinate={pickup} title="Pickup">
          <View style={styles.pickupPin}><View style={styles.pickupCore} /></View>
        </Marker>
      ) : null}
      {destination && phase === 'in_ride' ? (
        <Marker coordinate={destination} title="Destination">
          <View style={styles.destPin}><Icon name="flag" size={14} color={colors.gold} /></View>
        </Marker>
      ) : null}
      {driverLocation && phase !== 'searching' ? (
        <Marker coordinate={driverLocation} title={driver?.name}><CarMarker heading={driverLocation.heading} /></Marker>
      ) : null}
    </MapView>
  );

  const searchingSheet = (
    <View style={{ gap: space.lg }}>
      <View>
        <Row gap={space.xs}><Pulse color={colors.gold} /><Txt variant="overline" color={colors.goldText}>Searching</Txt></Row>
        <Txt variant="h1" style={{ marginTop: 4 }}>{title}</Txt>
        <Txt variant="small">{subtitle}</Txt>
      </View>
      {notice ? <Badge label={notice} tone="warning" icon="info" /> : null}
      {searchingFor > 180 ? (
        <Txt variant="small" color={colors.inkSoft}>Drivers are busy right now. You can keep waiting or cancel and try again shortly.</Txt>
      ) : null}
      <Button title="Cancel request" variant="secondary" size="md" onPress={handleCancel} />
    </View>
  );

  const tripSheet = (
    <View style={{ gap: space.lg }}>
      <View>
        <Row gap={space.xs}>
          <Pulse color={stale ? colors.warning : colors.success} />
          <Txt variant="overline" color={stale ? colors.warning : colors.success}>
            {stale ? 'Waiting for GPS' : live ? 'Live' : 'Demo'}
          </Txt>
          {live && socketStatus !== 'online' ? <Badge label="Reconnecting…" tone="warning" /> : null}
        </Row>
        <Txt variant="h1" style={{ marginTop: 4 }}>{title}</Txt>
        <Txt variant="small" numberOfLines={1}>{subtitle}</Txt>
        <View style={styles.progress}>
          {STEPS.map((p, i) => <View key={p} style={[styles.progressSeg, i <= stepIdx && { backgroundColor: colors.gold }]} />)}
        </View>
      </View>

      <View style={styles.driverCard}>
        <AnimatedAvatar name={driver?.name ?? 'Driver'} photoUri={driver?.photo || undefined} size={52} />
        <View style={{ flex: 1 }}>
          <Txt variant="bodyStrong" numberOfLines={1}>{driver?.name ?? 'Your driver'}</Txt>
          <Row gap={4}>
            <Icon name="star" size={12} color={colors.star} fill />
            <Txt variant="caption" numberOfLines={1}>
              {driver?.rating?.toFixed(1) ?? '5.0'} · {[driver?.vehicleColor, driver?.vehicleMake, driver?.vehicleModel].filter(Boolean).join(' ')}
            </Txt>
          </Row>
          {driver?.plateNumber ? (
            <View style={styles.plate}><Txt variant="smallStrong" style={{ letterSpacing: 1 }}>{driver.plateNumber}</Txt></View>
          ) : null}
        </View>
        <Row gap={space.xs}>
          <View>
            <IconButton icon="chat" variant="soft" onPress={() => navigation.navigate('Chat')} accessibilityLabel="Message driver" />
            {unread > 0 ? <View style={styles.unread}><Txt variant="caption" color={colors.white} style={{ fontSize: 10, lineHeight: 12 }}>{unread}</Txt></View> : null}
          </View>
          <IconButton icon="call" variant="gold" color={colors.espresso} onPress={callDriver} disabled={!driver?.phone} accessibilityLabel="Call driver" />
        </Row>
      </View>

      {estimatedPrice ? (
        <Row justify="space-between" style={{ paddingHorizontal: space.xs }}>
          <Txt variant="small">Fare</Txt>
          <Txt variant="bodyStrong">GH₵{estimatedPrice}</Txt>
        </Row>
      ) : null}

      <Row gap={space.xs}>
        {phase === 'in_ride' ? (
          <Button title="Share trip" variant="secondary" size="md" icon="share" onPress={() => navigation.navigate('SOS')} style={{ flex: 1 }} />
        ) : (
          <Button title="Cancel ride" variant="secondary" size="md" onPress={handleCancel} style={{ flex: 1 }} />
        )}
        <Button title="Safety" variant="danger" size="md" icon="shield" onPress={() => navigation.navigate('SOS')} style={{ flex: 1 }} />
      </Row>
    </View>
  );

  const sheet = phase === 'searching' ? searchingSheet : tripSheet;

  if (isDesktop) {
    return (
      <View style={[styles.desktop, { paddingTop: insets.top + space.lg }]}>
        <View style={{ width: 440 }}>
          <IconButton icon="back" onPress={() => navigation.navigate('MainTabs', undefined, { pop: true })} accessibilityLabel="Back to home" />
          <View style={[styles.desktopCard, { marginTop: space.lg }]}>{sheet}</View>
        </View>
        <View style={styles.desktopMap}>
          {map}
          {phase === 'searching' ? <View style={styles.radarWrap}><SearchRadar /></View> : null}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {map}
      {phase === 'searching' ? (
        <View style={[styles.radarWrap, { bottom: Math.min(420, height * 0.5) }]}><SearchRadar /></View>
      ) : null}
      <View style={[styles.topLeft, { top: insets.top + space.sm }]}>
        <IconButton icon="back" onPress={() => navigation.navigate('MainTabs', undefined, { pop: true })} accessibilityLabel="Back to home" />
      </View>
      <Animated.View style={[styles.sheetWrap, {
        opacity: sheetIn,
        transform: [{ translateY: sheetIn.interpolate({ inputRange: [0, 1], outputRange: [120, 0] }) }],
      }]}>
        <View style={[styles.sheet, { paddingBottom: insets.bottom + space.lg }]}>
          <View style={styles.handle} />
          {sheet}
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.canvas },
  topLeft: { position: 'absolute', left: space.md },
  carMarker: {
    width: 32, height: 32, borderRadius: 16, margin: 2, backgroundColor: colors.espresso, alignItems: 'center',
    justifyContent: 'center', borderWidth: 2, borderColor: colors.white, ...shadow.md,
  },
  pickupPin: { width: 24, height: 24, borderRadius: 12, margin: 6, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...shadow.md },
  pickupCore: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.gold },
  destPin: { width: 30, height: 30, borderRadius: 9, margin: 3, backgroundColor: colors.espresso, alignItems: 'center', justifyContent: 'center', ...shadow.md },
  radarWrap: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  radar: { width: 260, height: 260, alignItems: 'center', justifyContent: 'center' },
  radarRing: { position: 'absolute', width: 260, height: 260, borderRadius: 130, backgroundColor: colors.gold },
  radarCore: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...shadow.md },
  sheetWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
  sheet: {
    width: '100%', maxWidth: 560, backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl,
    paddingHorizontal: space.lg, paddingTop: space.sm, ...shadow.lg,
  },
  handle: { width: 40, height: 5, borderRadius: 3, backgroundColor: colors.border, alignSelf: 'center', marginBottom: space.md },
  progress: { flexDirection: 'row', gap: 6, marginTop: space.md },
  progressSeg: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.border },
  driverCard: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, borderRadius: radius.lg, backgroundColor: colors.surfaceAlt },
  plate: {
    alignSelf: 'flex-start', marginTop: 6, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong,
  },
  unread: {
    position: 'absolute', top: -2, right: -2, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4,
    backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.surface,
  },
  done: { flex: 1, backgroundColor: colors.espresso, paddingHorizontal: space.xl, justifyContent: 'space-between' },
  doneInner: { width: '100%', maxWidth: 440, alignSelf: 'center', alignItems: 'center' },
  doneBadge: { width: 96, height: 96, borderRadius: 32, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  desktop: { flex: 1, flexDirection: 'row', backgroundColor: colors.canvas, paddingHorizontal: space.xl, paddingBottom: space.xl, gap: space.xl },
  desktopCard: { backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, padding: space.xl, ...shadow.sm },
  desktopMap: { flex: 1, borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
});
