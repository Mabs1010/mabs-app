import React, { useCallback, useEffect, useState } from 'react';
import { Image, Linking, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import AnimatedAvatar from '../../components/AnimatedAvatar';
import { useAuthStore } from '../../store/authStore';
import { isLiveSession, joinAdmins, useSocketEvent } from '../../services/socket';
import AdminGate from '../../components/AdminGate';
import {
  clearAdminToken, getAdminToken, adminHireRates, adminSaveHireRates,
  adminApproveDriver, adminDrivers, adminHireBookings, adminReturnHire, adminRejectDriver, adminResolveSos, adminSetHireStatus, adminSosAlerts, adminStats,
} from '../../services/api';
import { VEHICLE_TYPES } from '../../utils/constants';
import {
  Alert, AppBar, Badge, Button, Card, colors, EmptyState, Icon, IconName, IconTile, radius, Row, Screen,
  SectionHeader, Segmented, shadow, space, TextField, Tone, Txt, useResponsive, VehicleArt,
} from '../../ui';
import { FUEL_POLICY } from '../../utils/zones';

// ── Demo data (dev builds without an admin account) ─────────────────────────
const DEMO_STATS = {
  ridesToday: 43, ridesTotal: 1247, driversOnline: 18, driversActive: 34, pendingApplications: 2,
  pendingHires: 3, faresToday: 2840, commissionToday: 568, openSos: 1,
};
const DEMO_DRIVERS = [
  { id: 'd1', name: 'Abena Nyarko', phone: '+233551112222', license_number: 'DL-778899', created_at: new Date().toISOString(),
    vehicles: [{ vehicle_type: 'suv', make: 'Toyota', model: 'RAV4', year: 2020, color: 'White', plate_number: 'GE-4410-20' }],
    driver_documents: [{ kind: 'id_document', url: null }, { kind: 'license', url: null }], missing_documents: ['vehicle_photo'] },
];
const DEMO_HIRES = [
  { id: 'b1', users: { name: 'Ama Owusu', phone: '+233241234567' }, pickup_address: 'Accra', destination_address: 'Kumasi',
    start_date: new Date(Date.now() + 2 * 86400e3).toISOString().slice(0, 10), start_time: '07:00', days: 2, vehicle_type: 'suv', estimated_price: 1100 },
];
const DEMO_ON_HIRE = [
  { id: 'b2', status: 'confirmed', users: { name: 'Kwame Asante', phone: '+233201112233' }, pickup_address: 'Accra', destination_address: 'Cape Coast',
    start_date: new Date(Date.now() - 2 * 86400e3).toISOString().slice(0, 10), start_time: '06:30', days: 1, trip_mode: 'long', vehicle_type: 'minivan', day_rate: 650, estimated_price: 650, final_price: 650 },
];

const DEMO_SOS = [
  { id: 's1', created_at: new Date(Date.now() - 4 * 60e3).toISOString(), lat: 5.6037, lng: -0.187, contacts_notified: 2,
    users: { name: 'Efua Mensah', phone: '+233244556677' }, rides: { pickup_address: 'Osu, Accra', destination_address: 'Accra Mall, Spintex Road' } },
];

/** Socket events and list rows have different shapes; normalise for display. */
const sosWho = (a: any) => {
  const p = a.users ?? a.drivers ?? { name: a.name, phone: a.phone };
  return { name: p?.name ?? 'Unknown', phone: p?.phone as string | undefined, role: a.drivers || a.type === 'driver' ? 'Driver' : 'Rider' };
};
const ago = (iso: string) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`;
};

const DOC_LABEL: Record<string, string> = { id_document: 'ID', license: 'Licence', vehicle_photo: 'Vehicle' };

export default function AdminDashboardScreen({ navigation }: any) {
  const { isDesktop } = useResponsive();
  const isAdmin = useAuthStore((s) => !!s.user?.isAdmin);
  const live = isAdmin && isLiveSession();
  const [tab, setTab] = useState<'overview' | 'sos' | 'drivers' | 'bookings' | 'prices'>('overview');
  // Hire day rates, edited as text while typing.
  const [prices, setPrices] = useState<Record<string, { insideAccra: string; outsideAccra: string }>>(() =>
    Object.fromEntries(VEHICLE_TYPES.map((v) => [v.id, { insideAccra: String(v.pricePerDay), outsideAccra: String(v.pricePerDay) }])));
  const [savedPrices, setSavedPrices] = useState<string>('');
  const [savingPrices, setSavingPrices] = useState(false);
  const [sos, setSos] = useState<any[]>(live ? [] : DEMO_SOS);
  const [stats, setStats] = useState<any>(live ? null : DEMO_STATS);
  const [drivers, setDrivers] = useState<any[]>(live ? [] : DEMO_DRIVERS);
  const [hires, setHires] = useState<any[]>(live ? [] : DEMO_HIRES);
  // Confirmed hires (on the road or coming up): closed with "Car returned".
  const [onHire, setOnHire] = useState<any[]>(live ? [] : DEMO_ON_HIRE);
  const [hireView, setHireView] = useState<'pending' | 'confirmed'>('pending');
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<any | null>(null);
  const [reason, setReason] = useState('');
  const [preview, setPreview] = useState<string | null>(null);
  // Real admins pass two-step sign-in (authenticator code) before anything loads.
  const [unlocked, setUnlocked] = useState(() => !live || !!getAdminToken());
  useEffect(() => {
    const t = getAdminToken();
    if (live && t) joinAdmins(t);
  }, [live]);

  const load = useCallback(async () => {
    if (!live || !unlocked) return;
    try {
      const [s, d, h, a, c] = await Promise.all([adminStats(), adminDrivers('pending'), adminHireBookings('pending'), adminSosAlerts('open'), adminHireBookings('confirmed')]);
      setStats(s.data); setDrivers(d.data.drivers ?? []); setHires(h.data.bookings ?? []); setSos(a.data.alerts ?? []); setOnHire(c.data.bookings ?? []);
      adminHireRates().then((r) => {
        const next = Object.fromEntries(Object.entries(r.data?.rates ?? {}).map(([k, v]: any) => [k, { insideAccra: String(v.insideAccra), outsideAccra: String(v.outsideAccra) }]));
        setPrices((p) => ({ ...p, ...next }));
        setSavedPrices(JSON.stringify({ ...next }));
      }).catch(() => {});
    } catch (err: any) {
      if (err?.response?.data?.code === 'ADMIN_2FA_REQUIRED') { clearAdminToken(); setUnlocked(false); return; }
      Alert.alert("Couldn't load admin data", err?.response?.data?.error ?? 'Check your connection.');
    }
  }, [live, unlocked]);
  useEffect(() => { load(); }, [load]);

  // Live SOS alerts. A new one jumps to the top and pops a dialog.
  useSocketEvent<any>('sos_alert', (a) => {
    setSos((prev) => (prev.some((x) => x.id === a.id) ? prev : [a, ...prev]));
    setStats((st: any) => (st ? { ...st, openSos: (st.openSos ?? 0) + 1 } : st));
    Alert.alert('SOS alert', `${sosWho(a).name} pressed SOS. Call them now.`, [
      { text: 'Later', style: 'cancel' },
      { text: 'View', onPress: () => setTab('sos') },
    ]);
  }, live && unlocked);
  useSocketEvent<any>('sos_update', ({ id }) => setSos((prev) => prev.filter((x) => x.id !== id)), live && unlocked);

  const act = async (key: string, fn: () => Promise<any>, after: () => void, done: string) => {
    if (!live) { after(); Alert.alert(done, 'Demo only: nothing was saved.'); return; }
    setBusy(key);
    try { await fn(); after(); load(); } catch (err: any) {
      Alert.alert('Action failed', err?.response?.data?.error ?? 'Please try again.');
    } finally { setBusy(null); }
  };

  const approve = (d: any) => act(`a-${d.id}`, () => adminApproveDriver(d.id), () => setDrivers((p) => p.filter((x) => x.id !== d.id)), `${d.name} approved`);
  const reject = () => {
    const d = rejecting;
    if (!d || reason.trim().length < 5) return;
    setRejecting(null);
    act(`r-${d.id}`, () => adminRejectDriver(d.id, reason.trim()), () => setDrivers((p) => p.filter((x) => x.id !== d.id)), `${d.name} rejected`);
    setReason('');
  };
  const setHire = (b: any, status: 'confirmed' | 'cancelled') =>
    act(`h-${b.id}`, () => adminSetHireStatus(b.id, status), () => setHires((p) => p.filter((x) => x.id !== b.id)), status === 'confirmed' ? 'Booking confirmed' : 'Booking cancelled');

  // Closing a hire: on time costs nothing extra; after the end time plus the
  // grace period, the server adds one day's rate per extra day.
  const returnHire = (b: any) => {
    Alert.alert('Car returned?', `Mark the hire for ${b.users?.name ?? 'this customer'} as returned now. If it is more than 1 hour past the end time, extra days are added at the day rate.`, [
      { text: 'Not yet', style: 'cancel' },
      {
        text: 'Car returned', onPress: async () => {
          if (!live) { setOnHire((p) => p.filter((x) => x.id !== b.id)); Alert.alert('Hire closed', 'Demo only: nothing was saved.'); return; }
          setBusy(`ret-${b.id}`);
          try {
            const r = await adminReturnHire(b.id);
            setOnHire((p) => p.filter((x) => x.id !== b.id));
            Alert.alert('Hire closed', r.data.lateDays
              ? `Returned ${r.data.lateDays} ${r.data.lateDays === 1 ? 'day' : 'days'} late: GH₵${Number(r.data.lateFee).toLocaleString()} added. Total GH₵${Number(r.data.finalPrice).toLocaleString()}. The customer has been told.`
              : `Returned on time. Total GH₵${Number(r.data.finalPrice).toLocaleString()}.`);
            load();
          } catch (err: any) {
            Alert.alert('Action failed', err?.response?.data?.error ?? 'Please try again.');
          } finally { setBusy(null); }
        },
      },
    ]);
  };

  const resolveSos = (a: any) =>
    act(`s-${a.id}`, () => adminResolveSos(a.id), () => setSos((p) => p.filter((x) => x.id !== a.id)), 'Alert resolved');
  const openUrl = (url: string) => Linking.openURL(url).catch(() => Alert.alert('Open', url));

  const savePrices = async () => {
    const rates: Record<string, { insideAccra: number; outsideAccra: number }> = {};
    for (const v of VEHICLE_TYPES) {
      const inside = Number(prices[v.id]?.insideAccra);
      const outside = Number(prices[v.id]?.outsideAccra);
      if (!Number.isFinite(inside) || inside < 1 || !Number.isFinite(outside) || outside < 1) {
        Alert.alert('Check the prices', `Enter a day rate for ${v.name} inside and outside Accra.`);
        return;
      }
      rates[v.id] = { insideAccra: inside, outsideAccra: outside };
    }
    if (!live) { Alert.alert('Prices saved', 'Demo only: nothing was saved.'); return; }
    setSavingPrices(true);
    try {
      await adminSaveHireRates(rates);
      setSavedPrices(JSON.stringify(prices));
      Alert.alert('Prices updated', 'New hire bookings use these day rates from now on. Existing bookings keep their price.');
    } catch (err: any) {
      Alert.alert("Couldn't save prices", err?.response?.data?.error ?? 'Please try again.');
    } finally { setSavingPrices(false); }
  };

  const STAT_TILES: { label: string; value: string; icon: IconName; tone: Tone }[] = stats ? [
    { label: 'Open SOS alerts', value: String(sos.length), icon: 'siren', tone: sos.length ? 'danger' : 'success' },
    { label: 'Rides today', value: String(stats.ridesToday), icon: 'car', tone: 'gold' },
    { label: 'Drivers online', value: `${stats.driversOnline}/${stats.driversActive}`, icon: 'users', tone: 'success' },
    { label: 'Fares today', value: `GH₵${Math.round(stats.faresToday).toLocaleString()}`, icon: 'money', tone: 'gold' },
    { label: 'Commission today', value: `GH₵${Math.round(stats.commissionToday).toLocaleString()}`, icon: 'trending', tone: 'info' },
    { label: 'Applications to review', value: String(stats.pendingApplications), icon: 'id-card', tone: 'warning' },
    { label: 'Hire bookings to confirm', value: String(stats.pendingHires), icon: 'clipboard', tone: 'warning' },
  ] : [];

  if (live && !unlocked) {
    return (
      <Screen header={<AppBar title="Admin" subtitle="Verify it's you" onBack={() => navigation.goBack()} />}>
        <AdminGate onUnlocked={() => setUnlocked(true)} />
      </Screen>
    );
  }

  return (
    <Screen
      width="wide"
      header={<AppBar title="Admin" subtitle={live ? 'Live data' : 'Demo data'} onBack={() => navigation.goBack()} />}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={colors.gold} />}>
      <View style={{ maxWidth: 520 }}>
        <Segmented
          options={[
            { value: 'overview', label: 'Overview' },
            { value: 'sos', label: `SOS${sos.length ? ` (${sos.length})` : ''}` },
            { value: 'drivers', label: `Applications${drivers.length ? ` (${drivers.length})` : ''}` },
            { value: 'bookings', label: `Hires${hires.length ? ` (${hires.length})` : ''}` },
            { value: 'prices', label: 'Prices' },
          ]}
          value={tab}
          onChange={setTab}
        />
      </View>

      {sos.length > 0 && tab !== 'sos' ? (
        <Pressable onPress={() => setTab('sos')} accessibilityRole="button" style={styles.sosBanner}>
          <Icon name="siren" size={20} color={colors.white} />
          <Txt variant="bodyStrong" color={colors.white} style={{ flex: 1 }}>
            {sos.length === 1 ? '1 open SOS alert' : `${sos.length} open SOS alerts`}
          </Txt>
          <Icon name="chevron" size={18} color={colors.white} />
        </Pressable>
      ) : null}

      {tab === 'sos' && (
        sos.length === 0 ? (
          <EmptyState icon="shield-check" title="No open SOS alerts" message="Alerts appear here the moment a rider or driver presses SOS." />
        ) : (
          <View style={{ gap: space.sm, marginTop: space.lg }}>
            {sos.map((a) => {
              const who = sosWho(a);
              return (
                <Card key={a.id} style={{ borderColor: colors.danger, borderWidth: 1 }}>
                  <Row gap={space.sm}>
                    <IconTile icon="siren" tone="danger" size={44} />
                    <View style={{ flex: 1 }}>
                      <Txt variant="bodyStrong">{who.name}</Txt>
                      <Txt variant="caption">{who.role} · {who.phone ?? 'no phone'} · {ago(a.created_at)}</Txt>
                    </View>
                    <Badge label={a.contacts_notified ? `${a.contacts_notified} ${a.contacts_notified === 1 ? 'contact' : 'contacts'} texted` : 'No contacts texted'} tone={a.contacts_notified ? 'neutral' : 'warning'} />
                  </Row>
                  {a.rides ? (
                    <Row gap={space.xs} style={{ marginTop: space.sm }}>
                      <Txt variant="small">{(a.rides.pickup_address ?? '').split(',')[0]}</Txt>
                      <Icon name="forward" size={14} color={colors.muted} />
                      <Txt variant="small">{(a.rides.destination_address ?? '').split(',')[0]}</Txt>
                    </Row>
                  ) : a.ride_id ? <Txt variant="small" style={{ marginTop: space.sm }}>During a trip</Txt> : null}
                  <Row gap={space.xs} style={{ marginTop: space.md, flexWrap: 'wrap' }}>
                    {who.phone ? <Button title="Call" icon="call" variant="danger" size="sm" full={false} onPress={() => openUrl(`tel:${who.phone}`)} /> : null}
                    {a.lat != null ? (
                      <Button title="Location" icon="map" variant="secondary" size="sm" full={false}
                        onPress={() => openUrl(`https://maps.google.com/?q=${a.lat},${a.lng}`)} />
                    ) : null}
                    <Button title="Resolve" icon="check" variant="dark" size="sm" full={false} loading={busy === `s-${a.id}`} onPress={() => resolveSos(a)} />
                  </Row>
                </Card>
              );
            })}
          </View>
        )
      )}

      {tab === 'overview' && (
        <View style={styles.grid}>
          {STAT_TILES.map((st) => (
            <Card key={st.label} style={{ width: (isDesktop ? '32.3%' : '48.8%') as any, gap: space.sm }}>
              <IconTile icon={st.icon} tone={st.tone} size={38} />
              <View>
                <Txt variant="h2">{st.value}</Txt>
                <Txt variant="caption">{st.label}</Txt>
              </View>
            </Card>
          ))}
          {!stats ? <Txt variant="small">Loading…</Txt> : null}
        </View>
      )}

      {tab === 'drivers' && (
        drivers.length === 0 ? (
          <EmptyState icon="id-card" title="No applications waiting" message="New driver applications will appear here for review." />
        ) : (
          <View style={{ gap: space.sm, marginTop: space.lg }}>
            {drivers.map((d) => {
              const v = d.vehicles?.[0];
              const vt = VEHICLE_TYPES.find((x) => x.id === v?.vehicle_type);
              return (
                <Card key={d.id}>
                  <Row gap={space.sm}>
                    <AnimatedAvatar name={d.name} size={44} />
                    <View style={{ flex: 1 }}>
                      <Txt variant="bodyStrong">{d.name}</Txt>
                      <Txt variant="caption">{d.phone} · Licence {d.license_number}</Txt>
                    </View>
                    <Badge label={`Applied ${new Date(d.created_at).toLocaleDateString([], { day: 'numeric', month: 'short' })}`} tone="neutral" />
                  </Row>
                  {v ? (
                    <Txt variant="small" style={{ marginTop: space.sm }}>
                      {vt?.name ?? v.vehicle_type} · {v.color} {v.make} {v.model} {v.year} · {v.plate_number}
                    </Txt>
                  ) : null}
                  <Row gap={space.xs} style={{ marginTop: space.md, flexWrap: 'wrap' }}>
                    {(d.driver_documents ?? []).map((doc: any) => (
                      <Pressable key={doc.kind} onPress={() => doc.url && setPreview(doc.url)} accessibilityRole="button" style={styles.doc}>
                        {doc.url ? <Image source={{ uri: doc.url }} style={styles.docImg} /> : <Icon name="file" size={22} color={colors.muted} />}
                        <Txt variant="caption">{DOC_LABEL[doc.kind] ?? doc.kind}</Txt>
                      </Pressable>
                    ))}
                    {(d.missing_documents ?? []).map((k: string) => (
                      <View key={k} style={[styles.doc, styles.docMissing]}>
                        <Icon name="x-circle" size={20} color={colors.danger} />
                        <Txt variant="caption" color={colors.danger}>{DOC_LABEL[k] ?? k} missing</Txt>
                      </View>
                    ))}
                  </Row>
                  <Row gap={space.xs} style={{ marginTop: space.md }}>
                    <Button title="Reject" variant="secondary" size="sm" full={false} onPress={() => { setRejecting(d); setReason(''); }} />
                    <Button title="Approve" variant="dark" size="sm" full={false} loading={busy === `a-${d.id}`}
                      disabled={(d.missing_documents ?? []).length > 0} onPress={() => approve(d)} />
                  </Row>
                </Card>
              );
            })}
          </View>
        )
      )}

      {tab === 'prices' && (
        <View style={{ gap: space.sm, marginTop: space.lg, maxWidth: 640 }}>
          <Txt variant="small">
            Hire is charged per day. Trips that stay inside Greater Accra use the first rate; any trip that starts or ends outside it uses the second. Changes apply to new bookings straight away.
          </Txt>
          {VEHICLE_TYPES.map((v) => (
            <Card key={v.id} style={{ gap: space.sm }}>
              <Row gap={space.sm}>
                <VehicleArt type={v.id} width={64} />
                <Txt variant="bodyStrong" style={{ flex: 1 }}>{v.name}</Txt>
              </Row>
              <Row gap={space.sm} align="flex-start">
                {(['insideAccra', 'outsideAccra'] as const).map((k) => (
                  <View key={k} style={{ flex: 1 }}>
                    <TextField
                      label={k === 'insideAccra' ? 'Inside Accra / day' : 'Outside Accra / day'}
                      value={prices[v.id]?.[k] ?? ''}
                      onChangeText={(t) => setPrices((p) => ({ ...p, [v.id]: { ...p[v.id], [k]: t.replace(/[^0-9.]/g, '') } }))}
                      keyboardType="decimal-pad"
                      prefix={<Txt variant="smallStrong" color={colors.muted}>GH₵</Txt>}
                    />
                  </View>
                ))}
              </Row>
            </Card>
          ))}
          <Row gap={6} align="flex-start">
            <Icon name="fuel" size={14} color={colors.goldText} />
            <Txt variant="caption" style={{ flex: 1 }}>Customers see: "{FUEL_POLICY}"</Txt>
          </Row>
          <Button title="Save prices" onPress={savePrices} loading={savingPrices}
            disabled={live && savedPrices === JSON.stringify(prices)} />
        </View>
      )}

      {tab === 'bookings' && (
        <View style={{ marginTop: space.lg }}>
          <Segmented
            options={[
              { value: 'pending', label: `To confirm${hires.length ? ` (${hires.length})` : ''}` },
              { value: 'confirmed', label: `Confirmed${onHire.length ? ` (${onHire.length})` : ''}` },
            ]}
            value={hireView}
            onChange={setHireView}
          />
          {(hireView === 'pending' ? hires : onHire).length === 0 ? (
            hireView === 'pending'
              ? <EmptyState icon="clipboard" title="No hire bookings waiting" message="New vehicle hire requests will appear here." />
              : <EmptyState icon="route" title="No confirmed hires" message="Confirmed hires show here until the car is returned." />
          ) : (
            <View style={{ gap: space.sm, marginTop: space.md }}>
              {(hireView === 'pending' ? hires : onHire).map((b) => {
                const billed = b.trip_mode === 'long' ? Math.max(1, Number(b.days ?? 1)) : 1;
                const end = new Date(Date.parse(`${String(b.start_date).slice(0, 10)}T${String(b.start_time ?? '08:00').slice(0, 5)}:00Z`) + billed * 86400e3);
                const overdue = hireView === 'confirmed' && Date.now() > end.getTime() + 60 * 60e3;
                return (
                  <Card key={b.id}>
                    <Row justify="space-between">
                      <Txt variant="bodyStrong">{b.users?.name ?? 'Rider'}</Txt>
                      <Txt variant="h3">GH₵{Math.round(Number(b.final_price ?? b.estimated_price ?? 0)).toLocaleString()}</Txt>
                    </Row>
                    <Row gap={space.xs} style={{ marginTop: 4 }}>
                      <Txt variant="small">{(b.pickup_address ?? '').split(',')[0]}</Txt>
                      <Icon name="forward" size={14} color={colors.muted} />
                      <Txt variant="small">{(b.destination_address ?? '').split(',')[0]}</Txt>
                    </Row>
                    <Txt variant="caption" style={{ marginTop: 2 }}>
                      {b.start_date} · {(b.start_time ?? '').slice(0, 5)} · {b.days} {b.days === 1 ? 'day' : 'days'} · {VEHICLE_TYPES.find((v) => v.id === b.vehicle_type)?.name ?? b.vehicle_type} · {b.users?.phone}
                    </Txt>
                    {hireView === 'confirmed' && !Number.isNaN(end.getTime()) ? (
                      <Row gap={6} style={{ marginTop: space.xs }}>
                        <Badge label={overdue ? 'Overdue' : 'Due back'} tone={overdue ? 'danger' : 'info'} icon="clock" />
                        <Txt variant="caption">{end.toISOString().slice(0, 10)} · {end.toISOString().slice(11, 16)}</Txt>
                      </Row>
                    ) : null}
                    <Row gap={space.xs} style={{ marginTop: space.md }}>
                      {hireView === 'pending' ? (
                        <>
                          <Button title="Cancel" variant="secondary" size="sm" full={false} onPress={() => setHire(b, 'cancelled')} />
                          <Button title="Confirm" variant="dark" size="sm" full={false} loading={busy === `h-${b.id}`} onPress={() => setHire(b, 'confirmed')} />
                        </>
                      ) : (
                        <>
                          <Button title="Cancel" variant="secondary" size="sm" full={false} onPress={() => setHire(b, 'cancelled')} />
                          <Button title="Car returned" variant="dark" size="sm" full={false} icon="check" loading={busy === `ret-${b.id}`} onPress={() => returnHire(b)} />
                        </>
                      )}
                    </Row>
                  </Card>
                );
              })}
            </View>
          )}
        </View>
      )}

      {/* Reject reason */}
      <Modal visible={!!rejecting} transparent animationType="fade" onRequestClose={() => setRejecting(null)}>
        <Pressable style={styles.overlay} onPress={() => setRejecting(null)}>
          <Pressable style={styles.dialog}>
            <Txt variant="h3">Reject {rejecting?.name}?</Txt>
            <Txt variant="small" style={{ marginTop: 4 }}>The driver will see this reason.</Txt>
            <TextField placeholder="e.g. Licence photo is blurry, please re-upload" value={reason} onChangeText={setReason} multiline style={{ marginTop: space.md }} />
            <Row gap={space.xs} style={{ marginTop: space.lg }}>
              <Button title="Back" variant="secondary" size="md" onPress={() => setRejecting(null)} style={{ flex: 1 }} />
              <Button title="Reject" variant="danger" size="md" onPress={reject} disabled={reason.trim().length < 5} style={{ flex: 1 }} />
            </Row>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Document preview */}
      <Modal visible={!!preview} transparent animationType="fade" onRequestClose={() => setPreview(null)}>
        <Pressable style={styles.overlay} onPress={() => setPreview(null)}>
          {preview ? <Image source={{ uri: preview }} style={styles.previewImg} resizeMode="contain" /> : null}
        </Pressable>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  sosBanner: {
    flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.lg, padding: space.md,
    borderRadius: radius.md, backgroundColor: colors.danger,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.sm, marginTop: space.lg },
  doc: {
    width: 92, height: 92, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceAlt,
    alignItems: 'center', justifyContent: 'center', gap: 4, overflow: 'hidden',
  },
  docImg: { width: '100%', height: 64 },
  docMissing: { borderStyle: 'dashed', borderColor: colors.danger, backgroundColor: colors.dangerSoft },
  overlay: { flex: 1, backgroundColor: 'rgba(28,20,16,0.6)', alignItems: 'center', justifyContent: 'center', padding: space.xl },
  dialog: { width: '100%', maxWidth: 440, backgroundColor: colors.surface, borderRadius: radius.xl, padding: space.xl, ...shadow.lg },
  previewImg: { width: '100%', height: '80%', maxWidth: 900 },
});
