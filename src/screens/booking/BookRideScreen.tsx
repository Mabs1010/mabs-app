import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SafeMapView as MapView, SafeMarker as Marker, SafePolyline as Polyline, PROVIDER_GOOGLE } from '../../components/MapViewWrapper';
import { VEHICLE_TYPES } from '../../utils/constants';
import {
  Alert, Badge, Button, colors, fonts, Icon, IconButton, IconTile, KeyValue, ListGroup, ListItem, radius,
  Row, SectionHeader, shadow, space, TextField, Txt, useResponsive,
 VehicleArt,
} from '../../ui';
import { useRideStore } from '../../store/rideStore';
import { useAuthStore } from '../../store/authStore';
import { getEstimate, requestRide, validatePromo } from '../../services/api';
import { haversineKm, estimateFare, estimateMinutes } from '../../utils/pricing';
import { DEMO_FALLBACKS } from '../../utils/devMode';
import { newSearchSession, PlaceResult, POPULAR_PLACES, resolvePlace, routeBetween, searchPlaces } from '../../services/geo';

// Offline/demo promo list — only used when the backend can't be reached in dev.
const DEMO_PROMOS: Record<string, number> = { MABS10: 10, GHANA5: 5, NEWUSER: 15 };
const MAP_PROVIDER = Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined;

export default function BookRideScreen({ navigation, route }: any) {
  // From MultiStop: extra stops + their surcharge (previously ignored).
  // From RideHistory "Rebook": the previous destination text.
  const multiStops: { id: string; address: string }[] = route?.params?.multiStops ?? [];
  const extraCharge: number = route?.params?.extraCharge ?? 0;
  const intermediateStops = multiStops.filter((s) => s.address.trim()).slice(0, -1);

  const [destQuery, setDestQuery] = useState<string>(route?.params?.rebook?.to ?? '');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<'search' | 'confirm'>('search');
  const [promoCode, setPromoCode] = useState('');
  const [promoDiscount, setPromoDiscount] = useState(0);
  const [promoApplied, setPromoApplied] = useState(false);
  const [surgeMultiplier] = useState(1.0); // 1.0 = normal, 1.5 = surge
  const [promoError, setPromoError] = useState('');
  const insets = useSafeAreaInsets();
  const { isDesktop, height } = useResponsive();

  const {
    pickup, destination, setDestination,
    selectedVehicleType, setVehicleType,
    estimatedPrice, estimatedTime, setEstimates, setRideId,
  } = useRideStore();

  const tripRoute = useRideStore((s) => s.route);
  const setTripRoute = useRideStore((s) => s.setRoute);
  // Road distance when we have a real route, otherwise straight-line × road factor.
  const tripKm = tripRoute?.distanceKm ?? (pickup && destination ? haversineKm(pickup, destination) * 1.25 : 0);

  // ── Place search (Google Places via the API, local list as fallback) ──
  const [results, setResults] = useState<PlaceResult[]>(POPULAR_PLACES.slice(0, 6));
  const [searching, setSearching] = useState(false);
  const session = useRef(newSearchSession());
  useEffect(() => {
    if (step !== 'search') return;
    let cancelled = false;
    setSearching(true);
    const t = setTimeout(async () => {
      const list = await searchPlaces(destQuery, pickup, session.current);
      if (!cancelled) { setResults(list); setSearching(false); }
    }, destQuery.trim().length < 2 ? 0 : 280);
    return () => { cancelled = true; clearTimeout(t); };
  }, [destQuery, step]);

  const applyPromo = async () => {
    const code = promoCode.trim().toUpperCase();
    if (!code) return;
    try {
      const res = await validatePromo(code);
      setPromoDiscount(res.data.discount ?? 0);
      setPromoApplied(true);
      setPromoError('');
    } catch (err: any) {
      const demoDiscount = !err?.response && DEMO_FALLBACKS ? DEMO_PROMOS[code] : undefined;
      if (demoDiscount) {
        setPromoDiscount(demoDiscount);
        setPromoApplied(true);
        setPromoError('');
      } else {
        setPromoError(err?.response?.data?.error ?? 'This promo code is not valid.');
      }
    }
  };

  const finalPrice = Math.max(0, estimatedPrice * surgeMultiplier + extraCharge - promoDiscount);

  const refreshEstimate = async (
    dest: { latitude: number; longitude: number },
    vehicleType: string,
  ) => {
    const from = useRideStore.getState().pickup; // may have just been set by the dev fallback
    if (!from) return;
    const km = haversineKm(from, dest);
    try {
      const res = await getEstimate(from.latitude, from.longitude, dest.latitude, dest.longitude, vehicleType);
      setEstimates(res.data.price ?? estimateFare(vehicleType, km), res.data.minutes ?? estimateMinutes(km));
    } catch {
      // Deterministic distance-based estimate (was Math.random()).
      setEstimates(estimateFare(vehicleType, km), estimateMinutes(km));
    }
  };

  const selectDestination = async (place: PlaceResult) => {
    let from = pickup;
    if (!from && DEMO_FALLBACKS) {
      // Dev/web preview without location access: start from central Accra.
      from = { latitude: 5.6037, longitude: -0.187, address: 'Osu, Accra (demo location)' };
      useRideStore.getState().setPickup(from);
    }
    if (!from) {
      Alert.alert('Location needed', 'We need your location first. Please enable location access.');
      return;
    }
    setLoading(true);
    try {
      const resolved = await resolvePlace(place, session.current);
      session.current = newSearchSession(); // a details call ends the billed session
      const dest = {
        latitude: resolved.latitude, longitude: resolved.longitude,
        address: [resolved.name, resolved.address].filter(Boolean).join(', '),
      };
      setDestination(dest);
      setDestQuery(resolved.name);
      const [trip] = await Promise.all([
        routeBetween(from, dest),
        refreshEstimate(dest, selectedVehicleType),
      ]);
      setTripRoute({ points: trip.points, distanceKm: trip.distanceKm, durationMin: trip.durationMin });
      // Prefer the routed drive time over the rough estimate when we have it.
      if (trip.live) setEstimates(useRideStore.getState().estimatedPrice, trip.durationMin);
      setStep('confirm');
    } catch {
      Alert.alert("Couldn't load that place", 'Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  // Home's saved-place shortcuts (Home / Work) jump straight to choosing a ride.
  useEffect(() => {
    const goTo: PlaceResult | undefined = route?.params?.goTo;
    if (goTo) selectDestination(goTo);
  }, []);

  const selectVehicle = (vehicleId: string) => {
    setVehicleType(vehicleId);
    // Price/ETA were not recalculated when switching vehicle type.
    if (destination) refreshEstimate(destination, vehicleId);
  };

  const handleRequestRide = async () => {
    if (!pickup || !destination) {
      Alert.alert('Missing info', 'Please set your pickup and destination.');
      return;
    }
    setLoading(true);
    try {
      const res = await requestRide({
        pickupLat: pickup.latitude, pickupLng: pickup.longitude, pickupAddress: pickup.address,
        destLat: destination.latitude, destLng: destination.longitude, destAddress: destination.address,
        vehicleType: selectedVehicleType,
        stops: intermediateStops.map((s) => ({ address: s.address.trim() })),
        ...(promoApplied ? { promoCode: promoCode.trim().toUpperCase() } : {}),
      });
      setRideId(res.data?.ride?.id ?? null); // was never stored, so cancel/rate couldn't reach the backend
      useRideStore.getState().setStatus('searching');
      useRideStore.getState().setDriver(null);
      useRideStore.getState().setDriverLocation(null);
      navigation.navigate('RideTracking');
    } catch (err: any) {
      if (!err?.response && DEMO_FALLBACKS) {
        // Dev only: backend not reachable — continue with the simulated ride.
        setRideId(null);
        navigation.navigate('RideTracking');
      } else {
        // Previously a failed request still showed a (fake) driver on the way.
        Alert.alert('Could not request ride', err?.response?.data?.error ?? 'Check your connection and try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const suggestions = results;
  const saved = useAuthStore((s) => s.user?.savedPlaces) ?? {};
  const savedList = (['home', 'work'] as const).filter((k) => saved[k]).map((k) => ({
    id: `saved-${k}`, name: k === 'home' ? 'Home' : 'Work', address: saved[k]!.address,
    latitude: saved[k]!.latitude, longitude: saved[k]!.longitude, icon: k,
  }));
  const chosen = VEHICLE_TYPES.find((v) => v.id === selectedVehicleType) ?? VEHICLE_TYPES[0];

  const map = (
    <MapView
      provider={MAP_PROVIDER}
      style={StyleSheet.absoluteFill}
      region={{ ...(pickup ?? { latitude: 5.6037, longitude: -0.187 }), latitudeDelta: 0.03, longitudeDelta: 0.03 }}
      fitTo={pickup && destination ? (tripRoute?.points?.length ? tripRoute.points : [pickup, destination]) : undefined}
      centerOffsetY={isDesktop ? 0 : 0}
      showsUserLocation={!pickup}>
      {pickup && destination ? (
        <Polyline coordinates={tripRoute?.points?.length ? tripRoute.points : [pickup, destination]} strokeColor={colors.espresso} strokeWidth={4} />
      ) : null}
      {pickup ? (
        <Marker coordinate={pickup} title="Pickup">
          <View style={styles.pinPickup}><View style={styles.pinPickupCore} /></View>
        </Marker>
      ) : null}
      {destination ? (
        <Marker coordinate={destination} title="Destination">
          <View style={styles.pinDest}><Icon name="flag" size={15} color={colors.gold} /></View>
        </Marker>
      ) : null}
    </MapView>
  );

  const routeCard = (
    <View style={styles.routeCard}>
      <View style={styles.rail}>
        <View style={styles.railStart} />
        <View style={styles.railLine} />
        <View style={styles.railEnd} />
      </View>
      <View style={{ flex: 1 }}>
        <View style={styles.routeRow}>
          <Txt variant="caption">Pickup</Txt>
          <Txt variant="bodyStrong" numberOfLines={1}>{pickup?.address ?? 'Current location'}</Txt>
        </View>
        <View style={styles.routeDivider} />
        <View style={styles.routeRow}>
          <Txt variant="caption">Destination</Txt>
          <TextInput
            style={styles.destInput}
            placeholder="Search a place"
            placeholderTextColor={colors.placeholder}
            value={destQuery}
            onChangeText={(v) => { setDestQuery(v); setStep('search'); setTripRoute(null); }}
            autoFocus={step === 'search'}
          />
        </View>
      </View>
      <IconButton icon="plus" variant="soft" size={36} onPress={() => navigation.navigate('MultiStop')} accessibilityLabel="Add a stop" />
    </View>
  );

  const searchStep = loading ? (
    <Row gap={space.sm} style={{ justifyContent: 'center', paddingVertical: space.xxl }}>
      <ActivityIndicator color={colors.gold} />
      <Txt variant="smallStrong" color={colors.inkSoft}>Getting prices…</Txt>
    </Row>
  ) : (
    <>
      {!destQuery.trim() && savedList.length ? (
        <>
          <SectionHeader title="Saved" />
          <ListGroup>
            {savedList.map((p) => (
              <ListItem key={p.id} icon={p.icon} tone="gold" title={p.name} subtitle={p.address} chevron={false}
                onPress={() => selectDestination(p)} />
            ))}
          </ListGroup>
        </>
      ) : null}
      <SectionHeader title={destQuery.trim().length >= 2 ? (searching ? 'Searching…' : 'Results') : 'Popular places'} />
      {suggestions.length ? (
        <ListGroup>
          {suggestions.map((item) => (
            <ListItem key={item.id} icon="pin" title={item.name} subtitle={item.address} onPress={() => selectDestination(item)} chevron={false} />
          ))}
        </ListGroup>
      ) : (
        <Txt variant="small" style={{ paddingVertical: space.lg }} align="center">No places match "{destQuery}".</Txt>
      )}
    </>
  );

  const confirmStep = destination ? (
    <>
      <SectionHeader title="Choose a ride" />
      <View style={{ gap: space.xs }}>
        {VEHICLE_TYPES.map((v) => {
          const active = selectedVehicleType === v.id;
          const price = active && estimatedPrice ? estimatedPrice : estimateFare(v.id, tripKm);
          return (
            <Pressable
              key={v.id}
              onPress={() => selectVehicle(v.id)}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              style={({ hovered }: any) => [styles.vehicle, active && styles.vehicleActive, !active && hovered && { borderColor: colors.borderStrong }]}>
              <View style={styles.vehicleArt}><VehicleArt type={v.id} width={68} paint={active ? colors.gold : '#D9CBB4'} /></View>
              <View style={{ flex: 1 }}>
                <Row gap={6}>
                  <Txt variant="bodyStrong">{v.name}</Txt>
                  <Row gap={2}><Icon name="user" size={12} color={colors.muted} /><Txt variant="caption">{v.seats}</Txt></Row>
                </Row>
                <Txt variant="small" numberOfLines={1}>{v.description}</Txt>
              </View>
              <Txt variant="h3">GH₵{price}</Txt>
            </Pressable>
          );
        })}
      </View>

      <SectionHeader title="Fare" />
      <View style={styles.fareCard}>
        <KeyValue label="Estimated trip time" value={`~${estimatedTime} min`} />
        <KeyValue label="Distance" value={`${tripKm.toFixed(1)} km`} />
        {intermediateStops.length > 0 ? (
          <KeyValue label={`${intermediateStops.length} extra ${intermediateStops.length === 1 ? 'stop' : 'stops'}`} value={`+GH₵${extraCharge}`} />
        ) : null}
        {surgeMultiplier > 1 ? <KeyValue label="High demand" value={`×${surgeMultiplier}`} valueColor={colors.warning} /> : null}
        {promoApplied ? <KeyValue label={`Promo ${promoCode.toUpperCase()}`} value={`−GH₵${promoDiscount}`} valueColor={colors.success} /> : null}
        <View style={styles.fareDivider} />
        <KeyValue label="Total" value={`GH₵${finalPrice.toFixed(0)}`} strong />
      </View>

      {!promoApplied ? (
        <TextField
          placeholder="Promo code"
          value={promoCode}
          onChangeText={(v) => { setPromoCode(v); setPromoError(''); }}
          autoCapitalize="characters"
          error={promoError}
          style={{ marginTop: space.md }}
          prefix={<Icon name="ticket" size={18} color={colors.muted} />}
          right={<Button title="Apply" variant="dark" size="sm" full={false} onPress={applyPromo} disabled={!promoCode.trim()} />}
        />
      ) : (
        <View style={{ marginTop: space.md }}><Badge label={`${promoCode.toUpperCase()} applied · GH₵${promoDiscount} off`} tone="success" icon="check" /></View>
      )}
    </>
  ) : null;

  const footer = step === 'confirm' && destination ? (
    <View style={[styles.footer, { paddingBottom: space.sm + insets.bottom }]}>
      <View style={styles.footerInner}>
        <Button title={`Request ${chosen.name} · GH₵${finalPrice.toFixed(0)}`} onPress={handleRequestRide} loading={loading} />
        <Button title="Schedule for later" variant="ghost" size="md" icon="calendar" onPress={() => navigation.navigate('ScheduleRide')} />
      </View>
    </View>
  ) : null;

  const panel = (
    <ScrollView contentContainerStyle={styles.panelContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <Txt variant="h2" style={{ marginBottom: space.md }}>{step === 'confirm' ? 'Confirm your ride' : 'Where are you going?'}</Txt>
      {routeCard}
      {step === 'search' ? searchStep : confirmStep}
    </ScrollView>
  );

  if (isDesktop) {
    return (
      <View style={[styles.desktop, { paddingTop: insets.top + space.lg }]}>
        <View style={styles.desktopPanel}>
          <Row style={{ marginBottom: space.md }}>
            <IconButton icon="back" onPress={() => navigation.goBack()} accessibilityLabel="Go back" />
          </Row>
          <View style={{ flex: 1 }}>{panel}</View>
          {footer}
        </View>
        <View style={styles.desktopMap}>{map}</View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={{ height: Math.round(height * (step === 'confirm' ? 0.26 : 0.3)) }}>
        {map}
        <View style={[styles.mapBack, { top: insets.top + space.sm }]}>
          <IconButton icon="back" onPress={() => navigation.goBack()} accessibilityLabel="Go back" />
        </View>
      </View>
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <View style={{ flex: 1 }}>{panel}</View>
        {footer}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.canvas },
  mapBack: { position: 'absolute', left: space.md },
  sheet: {
    flex: 1, marginTop: -24, backgroundColor: colors.canvas, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl,
    paddingTop: space.sm, ...shadow.lg,
  },
  handle: { width: 40, height: 5, borderRadius: 3, backgroundColor: colors.border, alignSelf: 'center', marginBottom: space.xs },
  panelContent: { paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: space.xxl, width: '100%', maxWidth: 640, alignSelf: 'center' },
  routeCard: {
    flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: colors.surface, borderRadius: radius.lg,
    borderWidth: 1, borderColor: colors.border, padding: space.md, ...shadow.sm,
  },
  rail: { alignItems: 'center', alignSelf: 'stretch', paddingVertical: 14 },
  railStart: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.gold },
  railLine: { flex: 1, width: 2, backgroundColor: colors.border, marginVertical: 4 },
  railEnd: { width: 10, height: 10, borderRadius: 2, backgroundColor: colors.espresso },
  routeRow: { gap: 2, paddingVertical: 2 },
  routeDivider: { height: 1, backgroundColor: colors.border, marginVertical: space.xs },
  destInput: {
    fontFamily: fonts.semibold, fontSize: 15, color: colors.ink, padding: 0, height: 24,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
  },
  vehicle: {
    flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.sm, paddingRight: space.md,
    borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface,
  },
  vehicleActive: { borderColor: colors.gold, backgroundColor: colors.goldSoft },
  vehicleArt: { width: 72, height: 40, alignItems: 'center', justifyContent: 'center' },
  fareCard: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, paddingHorizontal: space.lg, paddingVertical: space.sm },
  fareDivider: { height: 1, backgroundColor: colors.border, marginVertical: space.xs },
  footer: { borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface, paddingTop: space.sm, paddingHorizontal: space.lg },
  footerInner: { width: '100%', maxWidth: 640, alignSelf: 'center', gap: 2 },
  pinPickup: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', margin: 6, ...shadow.md },
  pinPickupCore: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.gold },
  pinDest: { width: 32, height: 32, borderRadius: 10, backgroundColor: colors.espresso, alignItems: 'center', justifyContent: 'center', margin: 2, ...shadow.md },
  desktop: { flex: 1, flexDirection: 'row', backgroundColor: colors.canvas, paddingHorizontal: space.xl, paddingBottom: space.xl, gap: space.xl },
  desktopPanel: { width: 460 },
  desktopMap: { flex: 1, borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
});
