import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { VEHICLE_TYPES } from '../../utils/constants';
import {
  Alert, AppBar, Badge, Button, Card, colors, EmptyState, Icon, IconTile, KeyValue, RadioRow, Row, Screen,
  SectionHeader, space, TextField, Txt,
} from '../../ui';
import { useRideStore } from '../../store/rideStore';
import { createHireBooking, getHireRates, validatePromo } from '../../services/api';
import { isLiveSession } from '../../services/socket';
import { dmyToIso } from '../../utils/date';
import { hireZone } from '../../utils/zones';
import { DEMO_FALLBACKS } from '../../utils/devMode';
import { usePaymentOptions } from '../../hooks/usePaymentOptions';
import { DEFAULT_HIRE_POLICY, HirePolicy, hireRules, hoursUntil } from '../../utils/hirePolicy';

// Offline/demo promo list — only used when the backend can't be reached in dev.
const DEMO_PROMOS: Record<string, number> = { MABS10: 10, GHANA5: 5, NEWUSER: 15, INTERCITY20: 20 };

export default function HireConfirmScreen({ navigation }: any) {
  const { hireBooking, setHireBooking } = useRideStore();
  const [promoCode, setPromoCode] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);
  const [loading, setLoading] = useState(false);
  const { momo } = usePaymentOptions();
  const [payMethod, setPayMethod] = useState<'wallet' | 'momo' | 'cash'>('momo');
  // Cash-only launch: never leave Mobile Money picked when it's switched off.
  useEffect(() => { if (!momo && payMethod === 'momo') setPayMethod('cash'); }, [momo, payMethod]);
  const [promoError, setPromoError] = useState('');
  // The customer must tick "I agree" before booking; the server checks it too.
  const [agreed, setAgreed] = useState(false);
  const [policy, setPolicy] = useState<HirePolicy>(DEFAULT_HIRE_POLICY);
  useEffect(() => {
    if (!isLiveSession()) return;
    getHireRates().then((r) => r.data?.policy && setPolicy({ ...DEFAULT_HIRE_POLICY, ...r.data.policy })).catch(() => {});
  }, []);

  if (!hireBooking) {
    return (
      <Screen header={<AppBar title="Confirm hire" onBack={() => navigation.goBack()} />}>
        <EmptyState icon="route" title="Nothing to confirm" message="Start a new hire booking to see it here." action="Go back" onAction={() => navigation.goBack()} />
      </Screen>
    );
  }

  const vehicle = VEHICLE_TYPES.find((v) => v.id === hireBooking.vehicleTypeId) ?? VEHICLE_TYPES[0];
  const finalPrice = Math.max(0, hireBooking.estimatedPrice - hireBooking.promoDiscount);
  // Hire is charged per day: a same-day trip is one day.
  const billedDays = hireBooking.tripMode === 'long' ? Math.max(1, hireBooking.days) : 1;
  const zone = hireZone(
    { lat: hireBooking.pickup.latitude, lng: hireBooking.pickup.longitude },
    { lat: hireBooking.destination.latitude, lng: hireBooking.destination.longitude },
  );

  const rules = hireRules(policy);
  const dayRate = Math.round(hireBooking.estimatedPrice / billedDays);
  const isoStart = dmyToIso(hireBooking.startDate);
  const hoursToPickup = isoStart ? hoursUntil(isoStart, hireBooking.startTime) : null;
  const lateBooking = hoursToPickup !== null && hoursToPickup < policy.freeCancelHours;

  const applyDiscount = (discount: number) => {
    setHireBooking({ ...hireBooking, promoDiscount: discount });
    setPromoApplied(true);
    setPromoError('');
  };

  const applyPromo = async () => {
    const code = promoCode.trim().toUpperCase();
    if (!code) return;
    try {
      const res = await validatePromo(code);
      applyDiscount(res.data.discount ?? 0);
    } catch (err: any) {
      const demoDiscount = !err?.response && DEMO_FALLBACKS ? DEMO_PROMOS[code] : undefined;
      if (demoDiscount) applyDiscount(demoDiscount);
      else setPromoError(err?.response?.data?.error ?? 'This promo code is not valid.');
    }
  };

  // Previously this only waited 1.5 s and showed "Booking Confirmed!" —
  // nothing was ever sent to the backend.
  const handleBook = async () => {
    const isoDate = dmyToIso(hireBooking.startDate);
    if (!isoDate) {
      Alert.alert('Invalid date', 'Please go back and enter the date as DD/MM/YYYY.');
      return;
    }
    if (!agreed) {
      Alert.alert('Hire terms', 'Please read the hire terms and tick "I agree" to book.');
      return;
    }
    setLoading(true);
    try {
      await createHireBooking({
        vehicleType: hireBooking.vehicleTypeId,
        tripMode: hireBooking.tripMode,
        pickupAddress: hireBooking.pickup.address,
        pickupLat: hireBooking.pickup.latitude,
        pickupLng: hireBooking.pickup.longitude,
        destinationAddress: hireBooking.destination.address,
        destLat: hireBooking.destination.latitude,
        destLng: hireBooking.destination.longitude,
        startDate: isoDate,
        startTime: hireBooking.startTime,
        days: hireBooking.days,
        passengers: hireBooking.passengers,
        notes: hireBooking.notes,
        estimatedKm: hireBooking.estimatedKm,
        estimatedPrice: hireBooking.estimatedPrice,
        promoCode: promoApplied ? promoCode.trim().toUpperCase() : undefined,
        paymentMethod: payMethod,
        termsAccepted: true,
      });
      navigation.reset({ index: 0, routes: [{ name: 'HireSuccess' }] });
    } catch (err: any) {
      if (!err?.response && DEMO_FALLBACKS) {
        // Dev only: backend unreachable — show the success screen for demoing.
        navigation.reset({ index: 0, routes: [{ name: 'HireSuccess' }] });
      } else {
        Alert.alert('Booking Failed', err?.response?.data?.error ?? 'Could not complete your booking. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const from = hireBooking.pickup.address.split(',')[0];
  const to = hireBooking.destination.address.split(',')[0];

  return (
    <Screen
      header={<AppBar title="Review your hire" subtitle="Check the details before you book" onBack={() => navigation.goBack()} />}
      footer={<Button title={`Confirm and book · GH₵${finalPrice.toFixed(0)}`} onPress={handleBook} loading={loading} disabled={!agreed} />}>
      <Card variant="dark">
        <Row gap={space.sm}>
          <IconTile icon={vehicle.icon} tone="dark" size={52} />
          <View style={{ flex: 1 }}>
            <Txt variant="h3" color={colors.onDark}>{vehicle.name}</Txt>
            <Txt variant="small" color={colors.onDarkSoft}>Up to {vehicle.seats} passengers</Txt>
          </View>
          <Badge label={hireBooking.tripMode === 'long' ? 'Multi-day' : 'Same-day'} tone="gold" />
        </Row>
        <View style={styles.routeBox}>
          <View style={{ flex: 1 }}>
            <Txt variant="caption" color={colors.onDarkMuted}>From</Txt>
            <Txt variant="h3" color={colors.onDark} numberOfLines={1}>{from}</Txt>
          </View>
          <View style={styles.routeArrow}><Icon name="forward" size={16} color={colors.espresso} /></View>
          <View style={{ flex: 1, alignItems: 'flex-end' }}>
            <Txt variant="caption" color={colors.onDarkMuted}>To</Txt>
            <Txt variant="h3" color={colors.onDark} numberOfLines={1}>{to}</Txt>
          </View>
        </View>
      </Card>

      <SectionHeader title="Trip details" />
      <Card>
        <KeyValue label="Date" value={hireBooking.startDate} />
        <KeyValue label="Pickup time" value={hireBooking.startTime} />
        {hireBooking.tripMode === 'long' ? <KeyValue label="Duration" value={`${hireBooking.days} ${hireBooking.days === 1 ? 'day' : 'days'}`} /> : null}
        <KeyValue label="Passengers" value={String(hireBooking.passengers)} />
        <KeyValue label="Distance" value={`~${hireBooking.estimatedKm} km`} />
        {hireBooking.notes ? (
          <View style={styles.notes}><Txt variant="caption">Notes</Txt><Txt variant="small" color={colors.ink}>{hireBooking.notes}</Txt></View>
        ) : null}
      </Card>

      <SectionHeader title="Payment" />
      <View style={{ gap: space.xs }}>
        {momo ? (
          <RadioRow icon="phone" title="Mobile Money" subtitle="MTN, Telecel or AirtelTigo" selected={payMethod === 'momo'} onPress={() => setPayMethod('momo')} />
        ) : null}
        <RadioRow icon="wallet" title="MABS Wallet" subtitle="Pay from your balance" selected={payMethod === 'wallet'} onPress={() => setPayMethod('wallet')} />
        <RadioRow icon="cash" title="Cash" subtitle="Pay the driver directly" selected={payMethod === 'cash'} onPress={() => setPayMethod('cash')} />
        {!momo ? <Txt variant="small">Mobile Money is coming soon.</Txt> : null}
      </View>

      <SectionHeader title="Price" />
      <Card>
        <KeyValue
          label={`GH₵${(hireBooking.estimatedPrice / billedDays).toFixed(0)} × ${billedDays} ${billedDays === 1 ? 'day' : 'days'}`}
          value={`GH₵${hireBooking.estimatedPrice.toFixed(0)}`}
        />
        <Txt variant="caption">{zone === 'inside' ? 'Inside Greater Accra day rate' : 'Outside Greater Accra day rate'}</Txt>
        {hireBooking.promoDiscount > 0 ? <KeyValue label="Promo discount" value={`−GH₵${hireBooking.promoDiscount}`} valueColor={colors.success} /> : null}
        <View style={{ height: 1, backgroundColor: colors.border, marginVertical: space.xs }} />
        <KeyValue label="Total" value={`GH₵${finalPrice.toFixed(0)}`} strong />
      </Card>
      <SectionHeader title="Hire terms" />
      <Card style={{ gap: space.md }}>
        {([
          ['user', 'Driver included', rules.driver],
          ['wallet', 'Deposit', rules.deposit],
          ['fuel', 'Fuel: full to full', 'The car comes with a full tank. Fill it back up at the end of your trip. Fuel is not included in the price.'],
          ['clock', 'Late return', rules.late],
          ['calendar', 'Cancelling', rules.cancel],
        ] as const).map(([icon, title, text]) => (
          <Row key={title} gap={space.sm} align="flex-start">
            <Icon name={icon} size={18} color={colors.goldText} style={{ marginTop: 2 }} />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="smallStrong">{title}</Txt>
              <Txt variant="small">{text}</Txt>
            </View>
          </Row>
        ))}
        {lateBooking ? (
          <View style={styles.warn}>
            <Icon name="info" size={16} color={colors.warning} />
            <Txt variant="small" color={colors.ink} style={{ flex: 1 }}>
              Pickup is less than {policy.freeCancelHours} hours away, so cancelling this booking would cost GH₵{dayRate}.
            </Txt>
          </View>
        ) : null}
      </Card>
      <Pressable
        onPress={() => setAgreed((v) => !v)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: agreed }}
        style={styles.agreeRow}>
        <View style={[styles.box, agreed && styles.boxOn]}>
          {agreed ? <Icon name="check" size={14} color={colors.espresso} strokeWidth={3} /> : null}
        </View>
        <Txt variant="small" color={colors.ink} style={{ flex: 1 }}>
          I agree to the hire terms above and the MABS terms of service.
        </Txt>
      </Pressable>
      <Pressable onPress={() => navigation.navigate('Legal', { doc: 'terms' })} accessibilityRole="link" style={{ paddingVertical: 4, paddingLeft: 32 }}>
        <Txt variant="smallStrong" color={colors.goldText}>Read the full terms of service</Txt>
      </Pressable>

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
        <View style={{ marginTop: space.md }}><Badge label={`${promoCode.toUpperCase()} applied · GH₵${hireBooking.promoDiscount} off`} tone="success" icon="check" /></View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  routeBox: {
    flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.lg, paddingTop: space.lg,
    borderTopWidth: 1, borderTopColor: colors.espressoLine,
  },
  routeArrow: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  warn: { flexDirection: 'row', gap: space.xs, alignItems: 'flex-start', backgroundColor: colors.warningSoft, borderRadius: 10, padding: space.sm },
  agreeRow: { flexDirection: 'row', gap: space.sm, alignItems: 'center', marginTop: space.md, paddingVertical: space.xs },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  notes: { marginTop: space.sm, paddingTop: space.sm, borderTopWidth: 1, borderTopColor: colors.border, gap: 2 },
});
