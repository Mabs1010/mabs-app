import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useRideStore } from '../../store/rideStore';
import { Button, Card, colors, Icon, KeyValue, Row, Screen, space, Txt } from '../../ui';

export default function HireSuccessScreen({ navigation }: any) {
  const { hireBooking, resetRide } = useRideStore();
  const pop = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.spring(pop, { toValue: 1, useNativeDriver: true, tension: 70, friction: 7 }),
      Animated.timing(fade, { toValue: 1, duration: 350, useNativeDriver: true }),
    ]).start();
  }, []);

  const total = Math.max(0, (hireBooking?.estimatedPrice ?? 0) - (hireBooking?.promoDiscount ?? 0));

  const goHome = () => { resetRide(); navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] }); };
  // RideHistory lives inside the tab navigator, so reset into MainTabs with that screen.
  const goTrips = () => { resetRide(); navigation.reset({ index: 0, routes: [{ name: 'MainTabs', params: { screen: 'RideHistory' } }] }); };

  return (
    <Screen
      width="narrow"
      footer={
        <View style={{ gap: space.xs }}>
          <Button title="View my trips" onPress={goTrips} />
          <Button title="Back to home" variant="secondary" onPress={goHome} />
        </View>
      }>
      <View style={styles.hero}>
        <Animated.View style={[styles.badge, { transform: [{ scale: pop }] }]}>
          <View style={styles.badgeInner}><Icon name="check" size={40} color={colors.white} strokeWidth={3} /></View>
        </Animated.View>
        <Animated.View style={{ opacity: fade, alignItems: 'center' }}>
          <Txt variant="h1" align="center">Booking confirmed</Txt>
          <Txt variant="body" color={colors.inkSoft} align="center" style={{ marginTop: space.xs, maxWidth: 320 }}>
            Your vehicle is reserved. We'll assign a driver and text you their details.
          </Txt>
        </Animated.View>
      </View>

      <Animated.View style={{ opacity: fade }}>
        <Card>
          <KeyValue label="From" value={hireBooking?.pickup.address.split(',')[0] ?? '—'} />
          <KeyValue label="To" value={hireBooking?.destination.address.split(',')[0] ?? '—'} />
          <KeyValue label="Date" value={hireBooking ? `${hireBooking.startDate} · ${hireBooking.startTime}` : '—'} />
          {hireBooking?.tripMode === 'long' ? (
            <KeyValue label="Duration" value={`${hireBooking.days} ${hireBooking.days === 1 ? 'day' : 'days'}`} />
          ) : null}
          <KeyValue label="Passengers" value={`${hireBooking?.passengers ?? 1}`} />
          <View style={{ height: 1, backgroundColor: colors.border, marginVertical: space.xs }} />
          <KeyValue label="Total" value={`GH₵${total.toFixed(0)}`} strong />
        </Card>
        <Row gap={space.sm} style={styles.hint}>
          <Icon name="phone" size={18} color={colors.goldText} />
          <Txt variant="small" style={{ flex: 1 }}>An SMS confirmation is on its way.</Txt>
        </Row>
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', paddingTop: space.xxl, paddingBottom: space.xl, gap: space.lg },
  badge: { width: 104, height: 104, borderRadius: 52, backgroundColor: colors.successSoft, alignItems: 'center', justifyContent: 'center' },
  badgeInner: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center' },
  hint: { marginTop: space.md, padding: space.md, borderRadius: 14, backgroundColor: colors.goldSoft },
});
