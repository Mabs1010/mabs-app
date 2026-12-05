import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { VEHICLE_TYPES } from '../../utils/constants';
import {
  Alert, AppBar, Badge, Button, Card, colors, EmptyState, Icon, IconTile, KeyValue, RadioRow, Row, Screen,
  SectionHeader, space, TextField, Txt,
} from '../../ui';
import { useRideStore } from '../../store/rideStore';
import { createHireBooking, validatePromo } from '../../services/api';
import { dmyToIso } from '../../utils/date';
import { FUEL_POLICY, hireZone } from '../../utils/zones';
import { DEMO_FALLBACKS } from '../../utils/devMode';

// Offline/demo promo list — only used when the backend can't be reached in dev.
const DEMO_PROMOS: Record<string, number> = { MABS10: 10, GHANA5: 5, NEWUSER: 15, INTERCITY20: 20 };

export default function HireConfirmScreen({ navigation }: any) {
  const { hireBooking, setHireBooking } = useRideStore();
  const [promoCode, setPromoCode] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [payMethod, setPayMethod] = useState<'wallet' | 'momo' | 'cash'>('momo');
  const [promoError, setPromoError] = useState('');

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
      footer={<Button title={`Confirm and book · GH₵${finalPrice.toFixed(0)}`} onPress={handleBook} loading={loading} />}>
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
        <RadioRow icon="phone" title="Mobile Money" subtitle="MTN, Telecel or AirtelTigo" selected={payMethod === 'momo'} onPress={() => setPayMethod('momo')} />
        <RadioRow icon="wallet" title="MABS Wallet" subtitle="Pay from your balance" selected={payMethod === 'wallet'} onPress={() => setPayMethod('wallet')} />
        <RadioRow icon="cash" title="Cash" subtitle="Pay the driver directly" selected={payMethod === 'cash'} onPress={() => setPayMethod('cash')} />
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
      <Card variant="flat" style={{ marginTop: space.sm, flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' }}>
        <Icon name="fuel" size={18} color={colors.goldText} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="smallStrong">Fuel policy</Txt>
          <Txt variant="small">{FUEL_POLICY} Fuel is not included in the price.</Txt>
        </View>
      </Card>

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
  notes: { marginTop: space.sm, paddingTop: space.sm, borderTopWidth: 1, borderTopColor: colors.border, gap: 2 },
});
