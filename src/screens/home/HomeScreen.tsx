import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SafeMapView, SafeMarker } from '../../components/MapViewWrapper';
import { useRideStore } from '../../store/rideStore';
import { useAuthStore } from '../../store/authStore';
import { requestLocationPermission, getCurrentLocation } from '../../services/locationService';
import { getNearbyDrivers, getNotifications } from '../../services/api';
import { useFocusEffect } from '@react-navigation/native';
import { isLiveSession } from '../../services/socket';
import { MOCK_DRIVERS } from '../../utils/mockData';
import AnimatedAvatar from '../../components/AnimatedAvatar';
import { DEMO_FALLBACKS } from '../../utils/devMode';
import { addressFor } from '../../services/geo';
import {
  Alert, colors, Icon, IconButton, IconName, radius, Row, shadow, space, Txt, useResponsive,
} from '../../ui';
import { useT } from '../../i18n';

// ── Driver pin on the map ────────────────────────────────────────────────────
function DriverMapPin() {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1600, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, []);
  return (
    <View style={pin.wrap}>
      <Animated.View style={[pin.ring, {
        opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] }),
        transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.9] }) }],
      }]} />
      <View style={pin.body}><Icon name="car" size={15} color={colors.gold} strokeWidth={2.4} /></View>
    </View>
  );
}

const pin = StyleSheet.create({
  wrap: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 36, height: 36, borderRadius: 18, backgroundColor: colors.gold },
  body: {
    width: 30, height: 30, borderRadius: 15, backgroundColor: colors.espresso, alignItems: 'center',
    justifyContent: 'center', borderWidth: 2, borderColor: colors.white, ...shadow.md,
  },
});

// ── Service tiles ────────────────────────────────────────────────────────────
function ServiceTile({ icon, title, subtitle, onPress, dark, compact }: {
  icon: IconName; title: string; subtitle: string; onPress: () => void; dark?: boolean; compact?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed, hovered }: any) => [
        styles.service, dark ? styles.serviceDark : styles.serviceLight, compact && { minHeight: 104, gap: space.sm },
        (pressed || hovered) && { transform: [{ translateY: -1 }], opacity: 0.94 },
      ]}>
      <View style={[styles.serviceIcon, { backgroundColor: dark ? 'rgba(212,160,23,0.16)' : colors.surface }]}>
        <Icon name={icon} size={22} color={dark ? colors.gold : colors.espresso} />
      </View>
      <View>
        <Txt variant="h3" color={dark ? colors.onDark : colors.espresso}>{title}</Txt>
        <Txt variant="caption" color={dark ? colors.onDarkSoft : 'rgba(36,20,10,0.72)'}>{subtitle}</Txt>
      </View>
      <View style={styles.serviceArrow}>
        <Icon name="arrow-up-right" size={16} color={dark ? colors.onDarkSoft : colors.espresso} />
      </View>
    </Pressable>
  );
}

function Shortcut({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={styles.shortcut}>
      {({ pressed, hovered }: any) => (
        <>
          <View style={[styles.shortcutIcon, (pressed || hovered) && { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder }]}>
            <Icon name={icon} size={20} color={colors.ink} />
          </View>
          <Txt variant="caption" color={colors.inkSoft} align="center" numberOfLines={1}>{label}</Txt>
        </>
      )}
    </Pressable>
  );
}

// ── Main HomeScreen ───────────────────────────────────────────────────────────
export default function HomeScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const t = useT();
  const { isDesktop, height } = useResponsive();
  // Short phones: keep the map visible by trimming the sheet.
  const compact = !isDesktop && height < 760;
  const mounted = useRef(true);
  const [region, setRegion] = useState({ latitude: 5.6037, longitude: -0.187, latitudeDelta: 0.05, longitudeDelta: 0.05 });

  const { setPickup, nearbyDrivers, setNearbyDrivers, selectedVehicleType } = useRideStore();
  const user = useAuthStore((s) => s.user);
  const firstName = user?.name?.split(' ')[0] ?? 'there';

  const sheetIn = useRef(new Animated.Value(0)).current;
  // Unread notifications drive the bell's dot (always on in demo mode).
  const [unread, setUnread] = useState(DEMO_FALLBACKS && !isLiveSession() ? 2 : 0);
  useFocusEffect(React.useCallback(() => {
    if (!isLiveSession()) return;
    getNotifications().then((r) => setUnread(Number(r.data?.unread ?? 0))).catch(() => {});
  }, []));

  // Mock drivers are a dev-only stand-in; release builds show only real drivers.
  const demoDrivers = DEMO_FALLBACKS ? MOCK_DRIVERS.filter((d) => d.available && d.city === 'Accra') : [];

  useEffect(() => {
    mounted.current = true;
    Animated.spring(sheetIn, { toValue: 1, useNativeDriver: true, tension: 60, friction: 11, delay: 120 }).start();
    initLocation();
    // Keep nearby drivers fresh while Home is open.
    const refresh = setInterval(() => {
      const p = useRideStore.getState().pickup;
      if (p) fetchNearbyDrivers(p.latitude, p.longitude, useRideStore.getState().selectedVehicleType);
    }, 20000);
    return () => { mounted.current = false; clearInterval(refresh); };
  }, []);

  const initLocation = async () => {
    const granted = await requestLocationPermission();
    if (!granted) {
      if (DEMO_FALLBACKS) {
        // Dev/web preview: browsers often block location — use central Accra so flows still work.
        setPickup({ latitude: 5.6037, longitude: -0.187, address: 'Osu, Accra (demo location)' });
        return;
      }
      Alert.alert('Location needed', 'Allow location access so MABS can find drivers near you.');
      return;
    }
    try {
      const coords = await getCurrentLocation();
      if (!mounted.current) return;
      setRegion({ ...coords, latitudeDelta: 0.02, longitudeDelta: 0.02 });
      setPickup({ ...coords, address: 'Current location' });
      fetchNearbyDrivers(coords.latitude, coords.longitude);
      // Replace "Current location" with a real street name when Maps is configured.
      addressFor(coords).then((address) => {
        if (address && mounted.current) setPickup({ ...coords, address });
      });
    } catch {
      if (DEMO_FALLBACKS && mounted.current) setPickup({ latitude: 5.6037, longitude: -0.187, address: 'Osu, Accra (demo location)' });
    }
  };

  const fetchNearbyDrivers = async (lat: number, lng: number, vehicleType = selectedVehicleType) => {
    try {
      const res = await getNearbyDrivers(lat, lng, vehicleType);
      if (!mounted.current) return;
      setNearbyDrivers(res.data?.drivers ?? []);
    } catch { }
  };

  const mapDrivers = nearbyDrivers.length > 0
    ? nearbyDrivers
    : demoDrivers.map((d) => ({ id: d.id, name: d.driverName, latitude: d.latitude, longitude: d.longitude }));
  const driverNames: string[] = nearbyDrivers.length > 0
    ? nearbyDrivers.map((d: any) => d.name ?? 'Driver')
    : demoDrivers.map((d) => d.driverName);
  const driverCount = driverNames.length;
  const hour = new Date().getHours();
  const greeting = t(hour < 12 ? 'greet.morning' : hour < 17 ? 'greet.afternoon' : 'greet.evening');

  const panel = (
    <View style={{ gap: space.lg }}>
      {/* Search */}
      <Pressable
        onPress={() => navigation.navigate('BookRide')}
        accessibilityRole="search"
        style={({ hovered }: any) => [styles.search, hovered && { borderColor: colors.borderStrong }]}>
        <Icon name="search" size={20} color={colors.ink} strokeWidth={2.4} />
        <Txt variant="bodyStrong" style={{ flex: 1 }}>{t('home.whereTo')}</Txt>
        <Pressable onPress={() => navigation.navigate('ScheduleRide')} style={styles.nowPill} hitSlop={6}>
          <Icon name="clock" size={14} color={colors.ink} />
          <Txt variant="smallStrong">{t('home.now')}</Txt>
          <Icon name="chevron-down" size={14} color={colors.ink} />
        </Pressable>
      </Pressable>

      {/* Services */}
      <Row gap={space.sm} align="stretch">
        <ServiceTile compact={compact} icon="car" title={t('home.ride')} subtitle={t('home.rideSub')} onPress={() => navigation.navigate('BookRide')} />
        <ServiceTile compact={compact} icon="route" title={t('home.hire')} subtitle={t('home.hireSub')} onPress={() => navigation.navigate('Hire')} dark />
      </Row>

      {/* Shortcuts */}
      <Row justify="space-between" gap={space.xs}>
        <Shortcut icon="calendar" label={t('home.schedule')} onPress={() => navigation.navigate('ScheduleRide')} />
        <Shortcut icon="pin" label={t('home.multiStop')} onPress={() => navigation.navigate('MultiStop')} />
        <Shortcut icon="saloon" label={t('home.cars')} onPress={() => navigation.navigate('AvailableCars')} />
        <Shortcut icon="shield" label={t('home.safety')} onPress={() => navigation.navigate('SOS')} />
      </Row>

      {/* Nearby */}
      {compact ? null : <Pressable onPress={() => navigation.navigate('AvailableCars')} style={styles.nearby}>
        <View style={styles.avatars}>
          {driverNames.slice(0, 3).map((n, i) => (
            <View key={n + i} style={[styles.avatarRing, { marginLeft: i === 0 ? 0 : -10 }]}>
              <AnimatedAvatar name={n} size={30} />
            </View>
          ))}
          {driverCount === 0 ? <View style={styles.liveDot} /> : null}
        </View>
        <View style={{ flex: 1 }}>
          <Txt variant="smallStrong">{driverCount > 0 ? t('home.driversNearby', { n: driverCount }) : t('home.looking')}</Txt>
          <Txt variant="caption">{driverCount > 0 ? t('home.closest') : t('home.lookingSub')}</Txt>
        </View>
        <Icon name="chevron" size={18} color={colors.placeholder} />
      </Pressable>}
    </View>
  );

  const map = (
    <SafeMapView style={StyleSheet.absoluteFill} region={region} showsUserLocation centerOffsetY={isDesktop ? 0 : -Math.min(230, height * (compact ? 0.33 : 0.27))}>
      {mapDrivers.map((d) => (
        <SafeMarker key={d.id} coordinate={{ latitude: d.latitude, longitude: d.longitude }} title={d.name}>
          <DriverMapPin />
        </SafeMarker>
      ))}
    </SafeMapView>
  );

  const header = (dark?: boolean) => (
    <Row gap={space.sm}>
      <Pressable onPress={() => navigation.navigate('Profile')} accessibilityLabel="Account" style={styles.avatarBtn}>
        <AnimatedAvatar name={user?.name ?? 'Rider'} photoUri={(user as any)?.profilePhoto} size={44} />
      </Pressable>
      <View style={{ flex: 1 }}>
        <Txt variant="caption" color={dark ? colors.onDarkSoft : colors.muted}>{greeting}</Txt>
        <Txt variant="h3" numberOfLines={1}>{firstName}</Txt>
      </View>
      <IconButton icon="bell" badge={unread > 0} onPress={() => navigation.navigate('Notifications')} accessibilityLabel={unread ? `Notifications, ${unread} unread` : 'Notifications'} />
    </Row>
  );

  // ── Desktop: panel + map side by side ──
  if (isDesktop) {
    return (
      <View style={[styles.desktop, { paddingTop: insets.top + space.lg }]}>
        <ScrollView style={styles.desktopPanel} contentContainerStyle={{ gap: space.xl, paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
          {header()}
          <Txt variant="display" style={{ fontSize: 32, lineHeight: 38 }}>{t('home.headed')}</Txt>
          {panel}
        </ScrollView>
        <View style={styles.desktopMap}>
          {map}
          <View style={styles.mapControls}>
            <IconButton icon="locate" onPress={initLocation} accessibilityLabel="Re-centre map" />
          </View>
        </View>
      </View>
    );
  }

  // ── Phone / tablet: map with bottom sheet ──
  return (
    <View style={styles.container}>
      {map}
      <View style={[styles.topBar, { top: insets.top + space.sm }]}>
        <View style={styles.topCard}>{header()}</View>
      </View>

      <Animated.View style={[styles.sheetWrap, {
        opacity: sheetIn,
        transform: [{ translateY: sheetIn.interpolate({ inputRange: [0, 1], outputRange: [80, 0] }) }],
      }]}>
        {compact ? null : (
          <View style={styles.locRow}>
            <IconButton icon="locate" onPress={initLocation} accessibilityLabel="Re-centre map" />
          </View>
        )}
        <View style={styles.sheet}>
          <View style={styles.handle} />
          {panel}
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.canvas },
  topBar: { position: 'absolute', left: 0, right: 0, paddingHorizontal: space.md, alignItems: 'center' },
  topCard: {
    width: '100%', maxWidth: 560, backgroundColor: colors.surface, borderRadius: radius.lg,
    paddingVertical: space.xs, paddingLeft: space.xs, paddingRight: space.xs, ...shadow.md,
  },
  avatarBtn: { borderRadius: 22 },
  sheetWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
  locRow: { width: '100%', maxWidth: 560, alignItems: 'flex-end', paddingHorizontal: space.md, marginBottom: space.sm },
  sheet: {
    width: '100%', maxWidth: 560, backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl,
    paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: 104, ...shadow.lg,
  },
  handle: { width: 40, height: 5, borderRadius: 3, backgroundColor: colors.border, alignSelf: 'center', marginBottom: space.md },
  search: {
    flexDirection: 'row', alignItems: 'center', gap: space.sm, height: 56, paddingLeft: space.md, paddingRight: 6,
    borderRadius: radius.md, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.surfaceAlt,
  },
  nowPill: {
    flexDirection: 'row', alignItems: 'center', gap: 4, height: 40, paddingHorizontal: 12,
    borderRadius: radius.pill, backgroundColor: colors.surface, ...shadow.sm,
  },
  service: { flex: 1, minHeight: 128, borderRadius: radius.lg, padding: space.md, justifyContent: 'space-between', gap: space.md },
  serviceLight: { backgroundColor: colors.gold },
  serviceDark: { backgroundColor: colors.espresso },
  serviceIcon: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  serviceArrow: { position: 'absolute', top: space.md, right: space.md },
  shortcut: { flex: 1, alignItems: 'center', gap: 6 },
  shortcutIcon: {
    width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
  },
  nearby: {
    flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.sm, paddingRight: space.md,
    borderRadius: radius.md, borderWidth: 1, borderColor: colors.border,
  },
  avatars: { flexDirection: 'row', alignItems: 'center', minWidth: 30 },
  avatarRing: { borderWidth: 2, borderColor: colors.surface, borderRadius: 17 },
  liveDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.success, marginLeft: 10 },
  // desktop
  desktop: { flex: 1, flexDirection: 'row', backgroundColor: colors.canvas, paddingHorizontal: space.xl, gap: space.xl, paddingBottom: space.xl },
  desktopPanel: { width: 420, flexGrow: 0 },
  desktopMap: { flex: 1, borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: colors.border, marginBottom: 88 },
  mapControls: { position: 'absolute', right: space.md, top: space.md },
});
