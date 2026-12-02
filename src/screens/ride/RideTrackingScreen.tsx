import React, { useEffect, useRef, useState } from 'react';
import { Animated, Linking, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  SafeMapView as MapView, SafeMarker as Marker,
  SafePolyline as Polyline, PROVIDER_GOOGLE,
} from '../../components/MapViewWrapper';
import { useRideStore } from '../../store/rideStore';
import { cancelRide } from '../../services/api';
import { sendRideNotification } from '../../services/notificationService';
import AnimatedAvatar from '../../components/AnimatedAvatar';
import {
  Alert, Button, colors, Icon, IconButton, radius, Row, shadow, space, Txt, useResponsive,
} from '../../ui';

const MAP_PROVIDER = Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined;

const MOCK_DRIVER = {
  id: 'd1', name: 'Kofi Asante', phone: '+233201234567',
  rating: 4.8,
  vehicleMake: 'Toyota', vehicleModel: 'Corolla',
  vehicleColor: 'White', plateNumber: 'GR-1234-22', photo: '',
  latitude: 5.6050, longitude: -0.1870,
};

// Simulated approach: driver starts ~400 m away and moves toward pickup
const buildDriverPath = (target: { latitude: number; longitude: number }) => [
  { latitude: target.latitude + 0.004, longitude: target.longitude - 0.003 },
  { latitude: target.latitude + 0.003, longitude: target.longitude - 0.002 },
  { latitude: target.latitude + 0.002, longitude: target.longitude - 0.001 },
  { latitude: target.latitude + 0.001, longitude: target.longitude },
  { latitude: target.latitude, longitude: target.longitude },
];

type Phase = 'arriving' | 'in_ride' | 'completed';

const PHASES: { id: Phase; label: string }[] = [
  { id: 'arriving', label: 'Driver on the way' },
  { id: 'in_ride', label: 'On trip' },
  { id: 'completed', label: 'Arrived' },
];

function CarMarker() {
  return (
    <View style={styles.carMarker}>
      <Icon name="car" size={16} color={colors.gold} strokeWidth={2.4} />
    </View>
  );
}

function LivePulse() {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(v, { toValue: 1, duration: 1400, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, []);
  return (
    <View style={{ width: 10, height: 10, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={{
        position: 'absolute', width: 10, height: 10, borderRadius: 5, backgroundColor: colors.success,
        opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.6, 0] }),
        transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 2.4] }) }],
      }} />
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.success }} />
    </View>
  );
}

// ── Completed ────────────────────────────────────────────────────────────────
function CompletedScreen({ navigation }: { navigation: any }) {
  const insets = useSafeAreaInsets();
  const pop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(pop, { toValue: 1, useNativeDriver: true, tension: 70, friction: 7 }).start();
  }, []);
  return (
    <View style={[styles.done, { paddingTop: insets.top + space.xxxl, paddingBottom: insets.bottom + space.xl }]}>
      <View style={styles.doneInner}>
        <Animated.View style={[styles.doneBadge, { transform: [{ scale: pop }] }]}>
          <Icon name="flag" size={36} color={colors.espresso} strokeWidth={2.4} />
        </Animated.View>
        <Txt variant="overline" color={colors.gold} align="center" style={{ marginTop: space.xl }}>Trip complete</Txt>
        <Txt variant="display" color={colors.onDark} align="center" style={{ marginTop: space.xs }}>You've arrived</Txt>
        <Txt variant="body" color={colors.onDarkSoft} align="center" style={{ marginTop: space.sm }}>
          Thanks for riding with MABS. How was {MOCK_DRIVER.name.split(' ')[0]}?
        </Txt>
      </View>
      <View style={styles.doneInner}>
        {/* Don't reset here: Rating needs the driver, fare and rideId; it resets when it finishes. */}
        <Button title="Rate your trip" icon="star" onPress={() => navigation.replace('Rating')} />
      </View>
    </View>
  );
}

// ── Main ─────────────────────────────────────────────────────────────────────
export default function RideTrackingScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const { isDesktop, height } = useResponsive();
  const { pickup, destination, setDriver, setStatus, rideId, estimatedPrice } = useRideStore();

  const [phase, setPhase] = useState<Phase>('arriving');
  const [etaSeconds, setEtaSeconds] = useState(180);

  const driverPath = buildDriverPath(pickup ?? { latitude: 5.6037, longitude: -0.187 });
  const [driverPos, setDriverPos] = useState(driverPath[0]);
  const pathIndex = useRef(0);
  const sheetIn = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    setDriver(MOCK_DRIVER);
    setStatus('driver_arriving');
    sendRideNotification('driver_found');
    Animated.spring(sheetIn, { toValue: 1, useNativeDriver: true, tension: 55, friction: 10 }).start();

    const mover = setInterval(() => {
      pathIndex.current += 1;
      if (pathIndex.current < driverPath.length) setDriverPos(driverPath[pathIndex.current]);
      else clearInterval(mover);
    }, 1500);
    const etaTick = setInterval(() => setEtaSeconds((s) => Math.max(0, s - 1)), 1000);
    const t1 = setTimeout(() => { setPhase('in_ride'); sendRideNotification('in_ride'); }, 10000);
    const t2 = setTimeout(() => { setPhase('completed'); setStatus('completed'); sendRideNotification('completed'); }, 25000);

    return () => { clearInterval(mover); clearInterval(etaTick); clearTimeout(t1); clearTimeout(t2); };
  }, []);

  const handleCancel = () => {
    Alert.alert('Cancel this ride?', 'Your driver is already on the way.', [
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
          useRideStore.getState().resetRide();
          navigation.navigate('MainTabs');
        },
      },
    ]);
  };

  const callDriver = () => Linking.openURL(`tel:${MOCK_DRIVER.phone}`).catch(() => {
    Alert.alert('Call your driver', MOCK_DRIVER.phone);
  });

  if (phase === 'completed') return <CompletedScreen navigation={navigation} />;

  const mins = Math.max(0, Math.ceil(etaSeconds / 60));
  const phaseIdx = PHASES.findIndex((p) => p.id === phase);
  const center = pickup ?? { latitude: 5.6037, longitude: -0.187 };

  const map = (
    <MapView
      provider={MAP_PROVIDER}
      style={StyleSheet.absoluteFill}
      region={{ ...center, latitudeDelta: 0.012, longitudeDelta: 0.012 }}
      centerOffsetY={isDesktop ? 0 : -Math.min(200, height * 0.24)}>
      <Polyline coordinates={driverPath} strokeColor={colors.gold} strokeWidth={4} />
      {pickup ? (
        <Marker coordinate={pickup} title="Pickup">
          <View style={styles.pickupPin}><View style={styles.pickupCore} /></View>
        </Marker>
      ) : null}
      <Marker coordinate={driverPos} title={MOCK_DRIVER.name}><CarMarker /></Marker>
    </MapView>
  );

  const sheet = (
    <View style={{ gap: space.lg }}>
      {/* status */}
      <View>
        <Row gap={space.xs}>
          <LivePulse />
          <Txt variant="overline" color={colors.success}>Live</Txt>
        </Row>
        <Txt variant="h1" style={{ marginTop: 4 }}>
          {phase === 'arriving' ? (mins === 0 ? 'Your driver is here' : `Arriving in ${mins} min`) : 'Enjoy your ride'}
        </Txt>
        <Txt variant="small" numberOfLines={1}>
          {phase === 'arriving' ? `Meet at ${pickup?.address ?? 'your pickup point'}` : `Heading to ${destination?.address?.split(',')[0] ?? 'your destination'}`}
        </Txt>
        <View style={styles.progress}>
          {PHASES.map((p, i) => (
            <View key={p.id} style={[styles.progressSeg, i <= phaseIdx && { backgroundColor: colors.gold }]} />
          ))}
        </View>
      </View>

      {/* driver */}
      <View style={styles.driverCard}>
        <AnimatedAvatar name={MOCK_DRIVER.name} size={52} />
        <View style={{ flex: 1 }}>
          <Txt variant="bodyStrong">{MOCK_DRIVER.name}</Txt>
          <Row gap={4}>
            <Icon name="star" size={12} color={colors.star} fill />
            <Txt variant="caption">{MOCK_DRIVER.rating} · {MOCK_DRIVER.vehicleColor} {MOCK_DRIVER.vehicleMake} {MOCK_DRIVER.vehicleModel}</Txt>
          </Row>
          <View style={styles.plate}><Txt variant="smallStrong" style={{ letterSpacing: 1 }}>{MOCK_DRIVER.plateNumber}</Txt></View>
        </View>
        <Row gap={space.xs}>
          <IconButton icon="chat" variant="soft" onPress={() => navigation.navigate('Chat')} accessibilityLabel="Message driver" />
          <IconButton icon="call" variant="gold" color={colors.espresso} onPress={callDriver} accessibilityLabel="Call driver" />
        </Row>
      </View>

      {estimatedPrice ? (
        <Row justify="space-between" style={styles.fareRow}>
          <Txt variant="small">Fare</Txt>
          <Txt variant="bodyStrong">GH₵{estimatedPrice}</Txt>
        </Row>
      ) : null}

      <Row gap={space.xs}>
        {phase === 'arriving' ? (
          <Button title="Cancel ride" variant="secondary" size="md" onPress={handleCancel} style={{ flex: 1 }} />
        ) : (
          <Button title="Share trip" variant="secondary" size="md" icon="share" onPress={() => navigation.navigate('SOS')} style={{ flex: 1 }} />
        )}
        <Button title="Safety" variant="danger" size="md" icon="shield" onPress={() => navigation.navigate('SOS')} style={{ flex: 1 }} />
      </Row>
    </View>
  );

  if (isDesktop) {
    return (
      <View style={[styles.desktop, { paddingTop: insets.top + space.lg }]}>
        <View style={{ width: 440 }}>
          <IconButton icon="back" onPress={() => navigation.navigate('MainTabs')} accessibilityLabel="Back to home" />
          <View style={[styles.desktopCard, { marginTop: space.lg }]}>{sheet}</View>
        </View>
        <View style={styles.desktopMap}>{map}</View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {map}
      <View style={[styles.topLeft, { top: insets.top + space.sm }]}>
        <IconButton icon="back" onPress={() => navigation.navigate('MainTabs')} accessibilityLabel="Back to home" />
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
  sheetWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
  sheet: {
    width: '100%', maxWidth: 560, backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl,
    paddingHorizontal: space.lg, paddingTop: space.sm, ...shadow.lg,
  },
  handle: { width: 40, height: 5, borderRadius: 3, backgroundColor: colors.border, alignSelf: 'center', marginBottom: space.md },
  progress: { flexDirection: 'row', gap: 6, marginTop: space.md },
  progressSeg: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.border },
  driverCard: {
    flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md,
    borderRadius: radius.lg, backgroundColor: colors.surfaceAlt,
  },
  plate: {
    alignSelf: 'flex-start', marginTop: 6, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong,
  },
  fareRow: { paddingHorizontal: space.xs },
  done: { flex: 1, backgroundColor: colors.espresso, paddingHorizontal: space.xl, justifyContent: 'space-between' },
  doneInner: { width: '100%', maxWidth: 440, alignSelf: 'center', alignItems: 'center' },
  doneBadge: { width: 96, height: 96, borderRadius: 32, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  desktop: { flex: 1, flexDirection: 'row', backgroundColor: colors.canvas, paddingHorizontal: space.xl, paddingBottom: space.xl, gap: space.xl },
  desktopCard: { backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, padding: space.xl, ...shadow.sm },
  desktopMap: { flex: 1, borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
});
