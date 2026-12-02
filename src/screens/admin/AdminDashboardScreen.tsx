import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import AnimatedAvatar from '../../components/AnimatedAvatar';
import {
  Alert, AppBar, Badge, Button, Card, colors, Icon, IconName, IconTile, ListGroup, ListItem, Row, Screen,
  SectionHeader, Segmented, space, Tone, Txt, useResponsive,
} from '../../ui';

// Mock-only admin view (dev builds). TODO(upgrade): real admin API + role checks.
const MOCK_STATS = {
  totalRides: 1247,
  todayRides: 43,
  activeDrivers: 18,
  totalDrivers: 34,
  todayRevenue: 2840,
  monthRevenue: 67500,
  pendingBookings: 7,
  completedToday: 38,
};

const MOCK_DRIVERS = [
  { id: 'd1', name: 'Kofi Asante', status: 'online', trips: 312, rating: 4.9, vehicle: 'Toyota Corolla' },
  { id: 'd2', name: 'Yaw Boateng', status: 'online', trips: 198, rating: 4.8, vehicle: 'Land Cruiser' },
  { id: 'd3', name: 'Abena Sarpong', status: 'offline', trips: 421, rating: 4.9, vehicle: 'Toyota HiAce' },
  { id: 'd4', name: 'Kwesi Mensah', status: 'on_trip', trips: 145, rating: 4.7, vehicle: 'Ford Ranger' },
];

const MOCK_BOOKINGS = [
  { id: 'b1', rider: 'Ama Owusu', from: 'Accra', to: 'Kumasi', date: 'Today 2PM', status: 'pending', amount: 350 },
  { id: 'b2', rider: 'Kwame Frimpong', from: 'Tema', to: 'Accra', date: 'Today 4PM', status: 'confirmed', amount: 45 },
  { id: 'b3', rider: 'Efua Mensah', from: 'Accra', to: 'Tamale', date: 'Tomorrow 8AM', status: 'pending', amount: 650 },
];

const STATUS_TONE: Record<string, Tone> = {
  online: 'success', offline: 'neutral', on_trip: 'warning', pending: 'warning', confirmed: 'success', cancelled: 'danger',
};

const STATS: { label: string; value: string; icon: IconName; tone: Tone }[] = [
  { label: "Today's rides", value: String(MOCK_STATS.todayRides), icon: 'car', tone: 'gold' },
  { label: 'Active drivers', value: `${MOCK_STATS.activeDrivers}/${MOCK_STATS.totalDrivers}`, icon: 'users', tone: 'success' },
  { label: 'Revenue today', value: `GH₵${MOCK_STATS.todayRevenue.toLocaleString()}`, icon: 'money', tone: 'gold' },
  { label: 'Pending bookings', value: String(MOCK_STATS.pendingBookings), icon: 'clipboard', tone: 'warning' },
  { label: 'Total rides', value: MOCK_STATS.totalRides.toLocaleString(), icon: 'chart', tone: 'info' },
  { label: 'Revenue this month', value: `GH₵${MOCK_STATS.monthRevenue.toLocaleString()}`, icon: 'trending', tone: 'info' },
];

const ACTIONS: { icon: IconName; label: string }[] = [
  { icon: 'megaphone', label: 'Send push notification' },
  { icon: 'ticket', label: 'Create promo code' },
  { icon: 'cash', label: 'Process driver payouts' },
  { icon: 'file', label: 'Export reports' },
];

export default function AdminDashboardScreen({ navigation }: any) {
  const { isTablet, isDesktop } = useResponsive();
  const [tab, setTab] = useState<'overview' | 'drivers' | 'bookings'>('overview');
  const statWidth = isDesktop ? '32.3%' : '48.8%';

  return (
    <Screen width="wide" header={<AppBar title="Admin" subtitle="Dev preview · sample data" onBack={() => navigation.goBack()} />}>
      <View style={{ maxWidth: 480 }}>
        <Segmented
          options={[{ value: 'overview', label: 'Overview' }, { value: 'drivers', label: 'Drivers' }, { value: 'bookings', label: 'Bookings' }]}
          value={tab}
          onChange={setTab}
        />
      </View>

      {tab === 'overview' && (
        <>
          <View style={styles.grid}>
            {STATS.map((st) => (
              <Card key={st.label} style={{ width: statWidth as any, gap: space.sm }}>
                <IconTile icon={st.icon} tone={st.tone} size={38} />
                <View>
                  <Txt variant="h2">{st.value}</Txt>
                  <Txt variant="caption">{st.label}</Txt>
                </View>
              </Card>
            ))}
          </View>
          <SectionHeader title="Quick actions" />
          <ListGroup style={isTablet ? { maxWidth: 560 } : undefined}>
            {ACTIONS.map((a) => (
              <ListItem key={a.label} icon={a.icon} title={a.label} onPress={() => Alert.alert(a.label, 'Coming soon.')} />
            ))}
          </ListGroup>
        </>
      )}

      {tab === 'drivers' && (
        <>
          <SectionHeader title={`Drivers (${MOCK_DRIVERS.length})`} action="Add driver" onAction={() => Alert.alert('Add driver', 'Coming soon.')} />
          <ListGroup>
            {MOCK_DRIVERS.map((d) => (
              <ListItem
                key={d.id}
                leading={<AnimatedAvatar name={d.name} size={38} />}
                title={d.name}
                subtitle={`${d.vehicle} · ${d.rating} rating · ${d.trips} trips`}
                right={<Badge label={d.status.replace('_', ' ')} tone={STATUS_TONE[d.status]} />}
                onPress={() => Alert.alert(d.name, 'Driver management is coming soon.')}
              />
            ))}
          </ListGroup>
        </>
      )}

      {tab === 'bookings' && (
        <>
          <SectionHeader title="Hire bookings" />
          <View style={{ gap: space.sm }}>
            {MOCK_BOOKINGS.map((b) => (
              <Card key={b.id}>
                <Row justify="space-between">
                  <Txt variant="bodyStrong">{b.rider}</Txt>
                  <Txt variant="h3">GH₵{b.amount}</Txt>
                </Row>
                <Row gap={space.xs} style={{ marginTop: 4 }}>
                  <Txt variant="small">{b.from}</Txt>
                  <Icon name="forward" size={14} color={colors.muted} />
                  <Txt variant="small">{b.to}</Txt>
                  <Txt variant="caption">· {b.date}</Txt>
                </Row>
                <Row justify="space-between" style={{ marginTop: space.md }}>
                  <Badge label={b.status} tone={STATUS_TONE[b.status]} />
                  {b.status === 'pending' ? (
                    <Row gap={space.xs}>
                      <Button title="Reject" variant="secondary" size="sm" full={false} onPress={() => Alert.alert('Rejected', `Booking for ${b.rider} rejected (demo).`)} />
                      <Button title="Approve" variant="dark" size="sm" full={false} onPress={() => Alert.alert('Approved', `Booking for ${b.rider} approved (demo).`)} />
                    </Row>
                  ) : null}
                </Row>
              </Card>
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.sm, marginTop: space.lg },
});
