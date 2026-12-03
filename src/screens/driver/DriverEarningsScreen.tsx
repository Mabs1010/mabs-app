import React, { useCallback, useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getDriverEarnings } from '../../services/api';
import { tokenRole } from '../../services/socket';
import {
  AppBar, Card, colors, EmptyState, Icon, ListGroup, ListItem, radius, Row, Screen, SectionHeader, Segmented, space, Stat, Txt,
} from '../../ui';

type Row = { created_at: string; gross_amount: number; net_amount: number };
type Period = 'week' | 'month' | 'all';

// Demo rows for builds without a backend.
const DEMO: Row[] = [0, 1, 2, 3, 4, 5, 6].flatMap((d) =>
  Array.from({ length: [8, 6, 10, 5, 12, 7, 9][d] }, (_, i) => {
    const t = new Date(); t.setDate(t.getDate() - d); t.setHours(8 + i);
    const gross = 35 + ((d * 7 + i * 13) % 40);
    return { created_at: t.toISOString(), gross_amount: gross, net_amount: Math.round(gross * 0.8) };
  }));

const dayKey = (iso: string) => new Date(iso).toDateString();
const dayLabel = (key: string) => {
  const d = new Date(key); const today = new Date();
  const y = new Date(); y.setDate(y.getDate() - 1);
  if (key === today.toDateString()) return 'Today';
  if (key === y.toDateString()) return 'Yesterday';
  return d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
};

export default function DriverEarningsScreen() {
  const live = tokenRole() === 'driver';
  const [period, setPeriod] = useState<Period>('week');
  const [rows, setRows] = useState<Row[]>(live ? [] : DEMO);
  const [lifetime, setLifetime] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!live) return;
    try {
      const res = await getDriverEarnings();
      setRows((res.data?.earnings ?? []).map((e: any) => ({
        created_at: e.created_at, gross_amount: Number(e.gross_amount), net_amount: Number(e.net_amount),
      })));
      setLifetime(Number(res.data?.totalEarnings ?? 0));
    } catch { /* keep current */ }
  }, [live]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const inPeriod = useMemo(() => {
    const since = new Date();
    if (period === 'week') since.setDate(since.getDate() - 6);
    else if (period === 'month') since.setDate(since.getDate() - 29);
    since.setHours(0, 0, 0, 0);
    return period === 'all' ? rows : rows.filter((r) => new Date(r.created_at) >= since);
  }, [rows, period]);

  const days = useMemo(() => {
    const map = new Map<string, { net: number; gross: number; trips: number }>();
    for (const r of inPeriod) {
      const k = dayKey(r.created_at);
      const d = map.get(k) ?? { net: 0, gross: 0, trips: 0 };
      d.net += r.net_amount; d.gross += r.gross_amount; d.trips += 1;
      map.set(k, d);
    }
    return [...map.entries()].sort((a, b) => +new Date(b[0]) - +new Date(a[0]));
  }, [inPeriod]);

  const totalNet = inPeriod.reduce((s, r) => s + r.net_amount, 0);
  const totalGross = inPeriod.reduce((s, r) => s + r.gross_amount, 0);
  const chart = days.slice(0, 7).reverse();
  const max = Math.max(1, ...chart.map(([, d]) => d.net));

  return (
    <Screen
      tabBarSpace
      header={<AppBar title="Earnings" large />}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={colors.gold} />}>
      <Segmented
        options={[{ value: 'week', label: '7 days' }, { value: 'month', label: '30 days' }, { value: 'all', label: 'All time' }]}
        value={period}
        onChange={setPeriod}
      />

      <View style={styles.hero}>
        <Txt variant="overline" color={colors.onDarkMuted}>You earned</Txt>
        <Txt variant="display" color={colors.onDark} style={{ marginTop: 4 }}>GH₵{Math.round(totalNet).toLocaleString()}</Txt>
        {chart.length ? (
          <View style={styles.chart}>
            {chart.map(([k, d]) => (
              <View key={k} style={styles.barCol}>
                <View style={[styles.bar, { height: `${(d.net / max) * 100}%` }, k === new Date().toDateString() && { backgroundColor: colors.gold }]} />
                <Txt variant="caption" color={colors.onDarkMuted}>{new Date(k).toLocaleDateString([], { weekday: 'short' })}</Txt>
              </View>
            ))}
          </View>
        ) : null}
      </View>

      <Row gap={space.xs} align="stretch" style={{ marginTop: space.md }}>
        <Stat label="Trips" value={String(inPeriod.length)} />
        <Stat label="Fares collected" value={`GH₵${Math.round(totalGross)}`} />
        {lifetime != null ? <Stat label="Lifetime" value={`GH₵${Math.round(lifetime)}`} /> : null}
      </Row>

      <Card variant="tinted" style={styles.note}>
        <Icon name="info" size={18} color={colors.goldText} />
        <Txt variant="small" color={colors.ink} style={{ flex: 1 }}>MABS keeps a 20% commission per trip. You keep 80%, paid to your wallet.</Txt>
      </Card>

      <SectionHeader title="By day" />
      {days.length ? (
        <ListGroup>
          {days.map(([k, d]) => (
            <ListItem key={k} icon="calendar" title={dayLabel(k)} subtitle={`${d.trips} ${d.trips === 1 ? 'trip' : 'trips'} · GH₵${Math.round(d.gross)} in fares`}
              right={<Txt variant="bodyStrong" color={colors.success}>GH₵{Math.round(d.net)}</Txt>} />
          ))}
        </ListGroup>
      ) : (
        <EmptyState icon="money" title="No earnings yet" message="Completed trips and your share of each fare will show up here." />
      )}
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
