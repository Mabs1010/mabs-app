import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useAuthStore } from '../../store/authStore';
import { MOCK_RIDE_REQUESTS } from '../../utils/mockData';
import AnimatedAvatar from '../../components/AnimatedAvatar';
import {
  AppBar, Badge, Button, Card, colors, EmptyState, Icon, IconName, IconTile, radius, Row, Screen, SectionHeader,
  space, Stat, Txt, useResponsive,
} from '../../ui';

type Request = typeof MOCK_RIDE_REQUESTS[number];

function OnlineToggle({ online, onChange }: { online: boolean; onChange: (v: boolean) => void }) {
  const x = useRef(new Animated.Value(online ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(x, { toValue: online ? 1 : 0, useNativeDriver: true, tension: 120, friction: 12 }).start();
  }, [online]);
  return (
    <Pressable onPress={() => onChange(!online)} accessibilityRole="switch" accessibilityState={{ checked: online }}
      style={[styles.toggle, online && { backgroundColor: colors.success }]}>
      <Animated.View style={[styles.knob, { transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, 30] }) }] }]} />
    </Pressable>
  );
}

function RequestCard({ req, onAccept, onDecline }: { req: Request; onAccept: () => void; onDecline: () => void }) {
  return (
    <Card>
      <Row gap={space.sm}>
        <AnimatedAvatar name={req.riderName} size={44} />
        <View style={{ flex: 1 }}>
          <Txt variant="bodyStrong">{req.riderName}</Txt>
          <Row gap={4}>
            <Icon name="star" size={12} color={colors.star} fill />
            <Txt variant="caption">{req.riderRating} · {req.riderTrips} trips · {req.time}</Txt>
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
        <Button title="Accept" icon="check" size="md" onPress={onAccept} style={{ flex: 2 }} />
      </Row>
    </Card>
  );
}

export default function DriverHomeScreen({ navigation }: any) {
  const { isTablet } = useResponsive();
  const user = useAuthStore((s) => s.user);
  const [online, setOnline] = useState(false);
  const [requests, setRequests] = useState(MOCK_RIDE_REQUESTS);

  const nav: { icon: IconName; label: string; go: () => void }[] = [
    { icon: 'money', label: 'Earnings', go: () => navigation.navigate('DriverEarnings') },
    // Profile/RideHistory live inside the tab navigator, so go through 'MainTabs'.
    { icon: 'route', label: 'Trips', go: () => navigation.navigate('MainTabs', { screen: 'RideHistory' }) },
    { icon: 'user', label: 'Account', go: () => navigation.navigate('MainTabs', { screen: 'Profile' }) },
    { icon: 'settings', label: 'Settings', go: () => navigation.navigate('Settings') },
  ];

  return (
    <Screen
      width={isTablet ? 'wide' : 'content'}
      header={<AppBar title={`Hi, ${user?.name?.split(' ')[0] ?? 'Driver'}`} subtitle="Driver dashboard" large
        onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined} />}>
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
        <OnlineToggle online={online} onChange={setOnline} />
      </Card>

      <Row gap={space.xs} align="stretch" style={{ marginTop: space.md }}>
        <Stat label="Today" value="GH₵320" />
        <Stat label="Trips" value="8" />
        <Stat label="Rating" value="4.8" />
      </Row>

      <View style={styles.navRow}>
        {nav.map((n) => (
          <Pressable key={n.label} onPress={n.go} style={({ hovered }: any) => [styles.navItem, hovered && { borderColor: colors.borderStrong }]}>
            <IconTile icon={n.icon} tone="gold" size={40} />
            <Txt variant="smallStrong">{n.label}</Txt>
          </Pressable>
        ))}
      </View>

      <SectionHeader title={online ? `Requests (${requests.length})` : 'Requests'} />
      {!online ? (
        <EmptyState icon="moon" title="You're offline" message="Turn on online mode to start receiving ride requests nearby."
          action="Go online" onAction={() => setOnline(true)} />
      ) : requests.length === 0 ? (
        <EmptyState icon="clock" title="Waiting for requests" message="New trips near you will appear here." />
      ) : (
        <View style={[{ gap: space.sm }, isTablet && styles.grid]}>
          {requests.map((r) => (
            <View key={r.id} style={isTablet ? { width: '48.5%' } : undefined}>
              <RequestCard
                req={r}
                onAccept={() => navigation.navigate('DriverTrip', { request: r })}
                onDecline={() => setRequests((p) => p.filter((x) => x.id !== r.id))}
              />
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
