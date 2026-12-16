import React, { useEffect, useRef, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SafeMapView, SafeMarker, SafePolyline } from '../../components/MapViewWrapper';
import AnimatedAvatar from '../../components/AnimatedAvatar';
import { completeTrip, markArrived, startTrip } from '../../services/api';
import { joinRide, leaveRide, sendDriverLocation, tokenRole, useSocketEvent } from '../../services/socket';
import { requestLocationPermission, warnLocationOnce, watchLocation } from '../../services/locationService';
import { routeBetween } from '../../services/geo';
import { haversineKm } from '../../utils/pricing';
import { Alert, Button, colors, Icon, IconButton, radius, Row, shadow, space, Txt, useResponsive } from '../../ui';
import type { DriverRequest } from './DriverHomeScreen';

type Phase = 'going_to_pickup' | 'arrived' | 'in_trip' | 'completed';
type Coord = { latitude: number; longitude: number };

const PHASE: Record<Phase, { step: number; title: string; sub: string; cta: string }> = {
  going_to_pickup: { step: 0, title: 'Head to pickup', sub: 'The rider can see you on the map', cta: "I've arrived" },
  arrived: { step: 1, title: 'Waiting for rider', sub: 'Check the rider’s name before you start', cta: 'Start trip' },
  in_trip: { step: 2, title: 'Trip in progress', sub: 'Drive safely', cta: 'Complete trip' },
  completed: { step: 3, title: 'Trip complete', sub: '', cta: '' },
};

export default function DriverTripScreen({ route, navigation }: any) {
  const insets = useSafeAreaInsets();
  const { height } = useResponsive();
  const request: DriverRequest | undefined = route.params?.request;
  const live = !!request?.live && tokenRole() === 'driver';
  const rideId = request?.id;
  const [phase, setPhase] = useState<Phase>('going_to_pickup');
  const [working, setWorking] = useState(false);
  const [me, setMe] = useState<(Coord & { heading?: number | null }) | null>(null);
  const [leg, setLeg] = useState<{ points: Coord[]; durationMin: number; distanceKm: number; from: Coord } | null>(null);
  const lastSent = useRef(0);
  const p = PHASE[phase];

  const pickup: Coord | null = request?.pickupLat != null ? { latitude: request.pickupLat, longitude: request.pickupLng! } : null;
  const dest: Coord | null = request?.destLat != null && Number.isFinite(request.destLat) ? { latitude: request.destLat, longitude: request.destLng! } : null;
  const target = phase === 'in_trip' ? dest : pickup;

  // Stream GPS to the rider (via the ride room) every few seconds.
  useEffect(() => {
    if (!live || !rideId) return;
    joinRide(rideId);
    let stop: (() => void) | null = null;
    requestLocationPermission().then((ok) => {
      if (!ok) { warnLocationOnce(() => Alert.alert('Location needed', 'The rider needs to see where you are. Allow location access.')); return; }
      stop = watchLocation((c: any) => {
        setMe({ latitude: c.latitude, longitude: c.longitude, heading: c.heading });
        if (Date.now() - lastSent.current < 3000) return;
        lastSent.current = Date.now();
        sendDriverLocation(c.latitude, c.longitude, rideId, c.heading);
      });
    });
    return () => { stop?.(); };
  }, [live, rideId]);

  // Rider cancelled while we were on the way.
  useSocketEvent('ride_cancelled', ({ rideId: id }) => {
    if (id !== rideId) return;
    leaveRide(id);
    Alert.alert('Ride cancelled', 'The rider cancelled this trip.', [{ text: 'OK', onPress: () => navigation.navigate('DriverTabs', { screen: 'DriverHome' }, { pop: true }) }]);
  }, live);

  // Route to the next stop; refresh after moving ~300 m.
  useEffect(() => {
    const from = me ?? (live ? null : pickup && { latitude: pickup.latitude + 0.004, longitude: pickup.longitude - 0.003 });
    if (!from || !target || phase === 'completed') return;
    if (leg && haversineKm(leg.from, from) < 0.3 && phase !== 'in_trip') return;
    let cancelled = false;
    routeBetween(from, target).then((r) => { if (!cancelled) setLeg({ points: r.points, durationMin: r.durationMin, distanceKm: r.distanceKm, from }); });
    return () => { cancelled = true; };
  }, [me?.latitude, me?.longitude, phase]);

  const step = async (fn: (id: string) => Promise<any>, next: Phase) => {
    if (!live || !rideId) { setPhase(next); return true; }
    setWorking(true);
    try {
      const res = await fn(rideId);
      setPhase(next);
      return res;
    } catch (err: any) {
      Alert.alert('Something went wrong', err?.response?.data?.error ?? 'Check your connection and try again.');
      return null;
    } finally {
      setWorking(false);
    }
  };

  const next = async () => {
    if (phase === 'going_to_pickup') await step(markArrived, 'arrived');
    else if (phase === 'arrived') { if (await step(startTrip, 'in_trip')) setLeg(null); }
    else if (phase === 'in_trip') {
      const res = await step(completeTrip, 'completed');
      if (!res) return;
      if (rideId) leaveRide(rideId);
      const earned = res?.data?.driverEarning ?? request?.price ?? 0;
      Alert.alert('Trip complete', `Nice work. You earned GH₵${Number(earned).toFixed(2)}.`, [
        { text: 'Done', onPress: () => navigation.navigate('DriverTabs', { screen: 'DriverHome' }, { pop: true }) },
      ]);
    }
  };

  const navigateExternally = () => {
    if (!target) return;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${target.latitude},${target.longitude}&travelmode=driving`;
    Linking.openURL(url).catch(() => {});
  };

  const fit = [me, target].filter(Boolean) as Coord[];

  return (
    <View style={styles.container}>
      <SafeMapView
        style={StyleSheet.absoluteFill}
        showsUserLocation
        region={pickup ? { ...pickup, latitudeDelta: 0.02, longitudeDelta: 0.02 } : undefined}
        fitTo={fit.length > 1 ? fit : undefined}
        centerOffsetY={-Math.min(220, height * 0.26)}>
        {leg ? <SafePolyline coordinates={leg.points} strokeColor={phase === 'in_trip' ? colors.espresso : colors.gold} strokeWidth={5} /> : null}
        {target ? (
          <SafeMarker coordinate={target} title={phase === 'in_trip' ? 'Drop-off' : 'Pickup'}>
            {phase === 'in_trip'
              ? <View style={styles.destPin}><Icon name="flag" size={14} color={colors.gold} /></View>
              : <View style={styles.pickupPin}><View style={styles.pickupCore} /></View>}
          </SafeMarker>
        ) : null}
      </SafeMapView>

      <View style={[styles.back, { top: insets.top + space.sm }]}>
        <IconButton icon="back" onPress={() => navigation.goBack()} accessibilityLabel="Go back" />
        <View style={{ marginTop: space.xs }}>
          <IconButton icon="shield" color={colors.danger} onPress={() => navigation.navigate('SOS', { rideId })} accessibilityLabel="Safety and SOS" />
        </View>
      </View>
      {target ? (
        <View style={[styles.navBtn, { top: insets.top + space.sm }]}>
          <Button title="Navigate" icon="navigation" size="sm" variant="dark" full={false} onPress={navigateExternally} />
        </View>
      ) : null}

      <View style={styles.sheetWrap}>
        <View style={[styles.sheet, { paddingBottom: insets.bottom + space.lg }]}>
          <View style={styles.progress}>
            {[0, 1, 2].map((i) => <View key={i} style={[styles.seg, i <= p.step && { backgroundColor: colors.gold }]} />)}
          </View>
          <View>
            <Txt variant="h1">{p.title}</Txt>
            <Txt variant="small">
              {leg && phase !== 'arrived' ? `${leg.durationMin} min · ${leg.distanceKm} km · ` : ''}{p.sub}
            </Txt>
          </View>

          <View style={styles.rider}>
            <AnimatedAvatar name={request?.riderName ?? 'Rider'} size={48} />
            <View style={{ flex: 1 }}>
              <Txt variant="bodyStrong">{request?.riderName ?? 'Rider'}</Txt>
              <Txt variant="caption" numberOfLines={1}>{phase === 'in_trip' ? request?.destination : request?.pickup}</Txt>
            </View>
            <Txt variant="h2">GH₵{request?.price ?? 0}</Txt>
          </View>

          <Row gap={space.xs}>
            {/* rider phone numbers aren't shared with drivers yet */}
            <Button title="Call" icon="call" variant="secondary" size="md" disabled={!request?.phone}
              onPress={() => request?.phone && Linking.openURL(`tel:${request.phone}`)} style={{ flex: 1 }} />
            <Button title="Message" icon="chat" variant="secondary" size="md" onPress={() => navigation.navigate('Chat', { rideId, peerName: request?.riderName })} style={{ flex: 1 }} />
          </Row>

          {phase !== 'completed' ? <Button title={p.cta} onPress={next} loading={working} /> : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.canvas },
  back: { position: 'absolute', left: space.md },
  navBtn: { position: 'absolute', right: space.md },
  pickupPin: { width: 24, height: 24, borderRadius: 12, margin: 6, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...shadow.md },
  pickupCore: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.gold },
  destPin: { width: 30, height: 30, borderRadius: 9, margin: 3, backgroundColor: colors.espresso, alignItems: 'center', justifyContent: 'center', ...shadow.md },
  sheetWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
  sheet: {
    width: '100%', maxWidth: 560, backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl,
    padding: space.lg, gap: space.md, ...shadow.lg,
  },
  progress: { flexDirection: 'row', gap: 6 },
  seg: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.border },
  rider: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, borderRadius: radius.lg, backgroundColor: colors.surfaceAlt },
});
