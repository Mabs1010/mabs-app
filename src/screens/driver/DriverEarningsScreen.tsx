import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppBar, Card, colors, Icon, ListGroup, ListItem, radius, Row, Screen, SectionHeader, Segmented, space, Stat, Txt } from '../../ui';

// TODO(upgrade): GET /drivers/earnings?period=…
const MOCK_EARNINGS = [
  { id: 'e1', date: 'Today', trips: 8, gross: 420, net: 336 },
  { id: 'e2', date: 'Yesterday', trips: 6, gross: 310, net: 248 },
  { id: 'e3', date: 'Mon', trips: 10, gross: 530, net: 424 },
  { id: 'e4', date: 'Sun', trips: 5, gross: 260, net: 208 },
  { id: 'e5', date: 'Sat', trips: 12, gross: 640, net: 512 },
];

export default function DriverEarningsScreen({ navigation }: any) {
  const [period, setPeriod] = useState<'week' | 'month' | 'all'>('week');
  const totalNet = MOCK_EARNINGS.reduce((s, e) => s + e.net, 0);
  const totalTrips = MOCK_EARNINGS.reduce((s, e) => s + e.trips, 0);
  const totalGross = MOCK_EARNINGS.reduce((s, e) => s + e.gross, 0);
  const max = Math.max(...MOCK_EARNINGS.map((e) => e.net));

  return (
    <Screen header={<AppBar title="Earnings" onBack={() => navigation.goBack()} />}>
      <Segmented
        options={[{ value: 'week', label: 'This week' }, { value: 'month', label: 'This month' }, { value: 'all', label: 'All time' }]}
        value={period}
        onChange={setPeriod}
      />

      <View style={styles.hero}>
        <Txt variant="overline" color={colors.onDarkMuted}>You earned</Txt>
        <Txt variant="display" color={colors.onDark} style={{ marginTop: 4 }}>GH₵{totalNet.toLocaleString()}</Txt>
        <View style={styles.chart}>
          {[...MOCK_EARNINGS].reverse().map((e) => (
            <View key={e.id} style={styles.barCol}>
              <View style={[styles.bar, { height: `${(e.net / max) * 100}%` }, e.date === 'Today' && { backgroundColor: colors.gold }]} />
              <Txt variant="caption" color={colors.onDarkMuted}>{e.date.slice(0, 3)}</Txt>
            </View>
          ))}
        </View>
      </View>

      <Row gap={space.xs} align="stretch" style={{ marginTop: space.md }}>
        <Stat label="Trips" value={String(totalTrips)} />
        <Stat label="Gross fares" value={`GH₵${totalGross}`} />
      </Row>

      <Card variant="tinted" style={styles.note}>
        <Icon name="info" size={18} color={colors.goldText} />
        <Txt variant="small" color={colors.ink} style={{ flex: 1 }}>MABS keeps a 20% commission per trip. You keep 80%.</Txt>
      </Card>

      <SectionHeader title="Daily breakdown" />
      <ListGroup>
        {MOCK_EARNINGS.map((e) => (
          <ListItem key={e.id} icon="calendar" title={e.date} subtitle={`${e.trips} trips · GH₵${e.gross} gross`}
            right={<Txt variant="bodyStrong" color={colors.success}>GH₵{e.net}</Txt>} />
        ))}
      </ListGroup>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { marginTop: space.lg, backgroundColor: colors.espresso, borderRadius: radius.xl, padding: space.xl },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, height: 120, marginTop: space.xl },
  barCol: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'flex-end', gap: 6 },
  bar: { width: '100%', maxWidth: 36, borderRadius: 8, backgroundColor: 'rgba(212,160,23,0.35)', minHeight: 6 },
  note: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.md, padding: space.md },
});
