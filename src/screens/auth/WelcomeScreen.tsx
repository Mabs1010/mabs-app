import React, { useEffect, useRef } from 'react';
import { Animated, ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Button, colors, GhanaFlag, Icon, IconName, Logo, radius, Row, shadow, space, Txt, useResponsive,
} from '../../ui';

const VEHICLES: { icon: IconName; label: string }[] = [
  { icon: 'saloon', label: 'Saloon' },
  { icon: 'suv', label: 'SUV' },
  { icon: 'pickup', label: 'Pickup' },
  { icon: 'minivan', label: 'Minivan' },
];

/** Product preview shown beside the hero on tablet/desktop. */
function PreviewCard() {
  return (
    <View style={styles.preview}>
      <Txt variant="h3">Where to?</Txt>
      <View style={styles.previewRoute}>
        <View style={styles.routeRail}>
          <View style={[styles.railDot, { backgroundColor: colors.gold }]} />
          <View style={styles.railLine} />
          <View style={[styles.railDot, { backgroundColor: colors.espresso, borderRadius: 2 }]} />
        </View>
        <View style={{ flex: 1, gap: space.sm }}>
          <View style={styles.previewField}><Txt variant="small" color={colors.ink}>East Legon, Accra</Txt></View>
          <View style={styles.previewField}><Txt variant="small" color={colors.ink}>Kotoka International Airport</Txt></View>
        </View>
      </View>
      {[
        { icon: 'saloon' as IconName, name: 'Saloon', eta: '3 min away', price: 'GH₵ 38', active: true },
        { icon: 'suv' as IconName, name: 'SUV / 4x4', eta: '6 min away', price: 'GH₵ 61', active: false },
      ].map((v) => (
        <View key={v.name} style={[styles.previewVehicle, v.active && styles.previewVehicleActive]}>
          <View style={styles.previewIcon}><Icon name={v.icon} size={22} color={colors.goldText} /></View>
          <View style={{ flex: 1 }}>
            <Txt variant="bodyStrong">{v.name}</Txt>
            <Txt variant="caption">{v.eta}</Txt>
          </View>
          <Txt variant="h3">{v.price}</Txt>
        </View>
      ))}
      <View style={styles.previewCta}>
        <Txt variant="button" color={colors.espresso}>Confirm Saloon</Txt>
      </View>
    </View>
  );
}

export default function WelcomeScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const { isTablet, isDesktop } = useResponsive();
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fade, { toValue: 1, duration: 600, useNativeDriver: true }).start();
  }, []);

  const rise = { opacity: fade, transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.espresso} />
      {/* soft gold glow */}
      <View style={[styles.glow, { top: -180, right: -140 }]} />
      <View style={[styles.glow, { bottom: -260, left: -220, opacity: 0.35 }]} />

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + space.md, paddingBottom: insets.bottom + space.xl }]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.column}>
          <Logo size={34} dark />

          <View style={[styles.body, isTablet && styles.bodyWide]}>
            <Animated.View style={[styles.hero, isTablet && { flex: 1, maxWidth: 520 }, rise]}>
              <Row gap={8} style={styles.kicker}>
                <GhanaFlag width={18} />
                <Txt variant="smallStrong" color={colors.onDarkSoft}>Made for Ghana</Txt>
              </Row>
              <Txt variant="display" color={colors.onDark} style={[styles.headline, isDesktop && { fontSize: 48, lineHeight: 56 }]}>
                Ride across Ghana,{'\n'}
                <Txt variant="display" color={colors.gold} style={isDesktop ? { fontSize: 48, lineHeight: 56 } : undefined}>your way.</Txt>
              </Txt>
              <Txt variant="body" color={colors.onDarkSoft} style={styles.sub}>
                City rides, intercity hire and group travel with verified drivers, upfront fares and MoMo payments.
              </Txt>

              <View style={styles.vehicles}>
                {VEHICLES.map((v) => (
                  <View key={v.label} style={styles.vehicleChip}>
                    <Icon name={v.icon} size={16} color={colors.gold} />
                    <Txt variant="smallStrong" color={colors.onDark}>{v.label}</Txt>
                  </View>
                ))}
              </View>

              <View style={styles.ctas}>
                <Button title="Create an account" iconRight="forward" onPress={() => navigation.navigate('Register')} />
                <Button title="I already have an account" variant="light" onPress={() => navigation.navigate('Login')} />
                <Button title="Drive with MABS" variant="ghostDark" icon="car" onPress={() => navigation.navigate('DriverRegister')}
                  style={{ marginTop: space.xxs }} />
              </View>
            </Animated.View>

            {isTablet ? (
              <Animated.View style={[styles.previewWrap, rise]}>
                <PreviewCard />
              </Animated.View>
            ) : null}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.espresso, overflow: 'hidden' },
  glow: { position: 'absolute', width: 520, height: 520, borderRadius: 260, backgroundColor: "rgba(212,160,23,0.05)" },
  scroll: { flexGrow: 1, paddingHorizontal: space.xl },
  column: { flex: 1, width: '100%', maxWidth: 1080, alignSelf: 'center' },
  body: { flex: 1, justifyContent: 'center', paddingVertical: space.xxl },
  bodyWide: { flexDirection: 'row', alignItems: 'center', gap: 56 },
  hero: { width: '100%' },
  kicker: {
    alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: colors.espressoLine,
  },
  headline: { marginTop: space.lg },
  sub: { marginTop: space.md, maxWidth: 440 },
  vehicles: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, marginTop: space.xl },
  vehicleChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 34,
    borderRadius: radius.pill, borderWidth: 1, borderColor: colors.espressoLine, backgroundColor: 'rgba(255,255,255,0.04)',
  },
  ctas: { gap: space.sm, marginTop: space.xxl, maxWidth: 420 },
  previewWrap: { flex: 1, alignItems: 'center' },
  preview: {
    width: '100%', maxWidth: 400, backgroundColor: colors.surface, borderRadius: radius.xl, padding: space.xl,
    gap: space.md, ...shadow.lg, transform: [{ rotate: '1.5deg' }],
  },
  previewRoute: { flexDirection: 'row', gap: space.sm, alignItems: 'stretch' },
  routeRail: { width: 14, alignItems: 'center', paddingVertical: 18 },
  railDot: { width: 10, height: 10, borderRadius: 5 },
  railLine: { flex: 1, width: 2, backgroundColor: colors.border, marginVertical: 4 },
  previewField: { height: 44, borderRadius: radius.sm, backgroundColor: colors.surfaceAlt, justifyContent: 'center', paddingHorizontal: space.sm },
  previewVehicle: {
    flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.sm,
    borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border,
  },
  previewVehicleActive: { borderColor: colors.gold, backgroundColor: colors.goldSoft },
  previewIcon: { width: 42, height: 42, borderRadius: 12, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  previewCta: { height: 50, borderRadius: radius.md, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
});
