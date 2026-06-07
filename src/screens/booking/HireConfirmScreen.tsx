import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, TextInput, Alert, ActivityIndicator,
} from 'react-native';
import { COLORS, VEHICLE_TYPES } from '../../utils/constants';
import { useRideStore } from '../../store/rideStore';

const VALID_PROMOS: Record<string, number> = { MABS10: 10, GHANA5: 5, NEWUSER: 15, INTERCITY20: 20 };

export default function HireConfirmScreen({ navigation }: any) {
  const { hireBooking, setHireBooking } = useRideStore();
  const [promoCode, setPromoCode] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [payMethod, setPayMethod] = useState<'wallet' | 'momo' | 'cash'>('momo');

  if (!hireBooking) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: COLORS.textLight }}>No booking data. Please go back.</Text>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginTop: 16 }}>
          <Text style={{ color: COLORS.primary, fontWeight: '700' }}>← Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const vehicle = VEHICLE_TYPES.find((v) => v.id === hireBooking.vehicleTypeId) ?? VEHICLE_TYPES[0];
  const finalPrice = Math.max(0, hireBooking.estimatedPrice - hireBooking.promoDiscount);

  const applyPromo = () => {
    const discount = VALID_PROMOS[promoCode.toUpperCase()];
    if (discount) {
      setHireBooking({ ...hireBooking, promoDiscount: discount });
      setPromoApplied(true);
      Alert.alert('Promo Applied!', `GH₵${discount} discount added.`);
    } else {
      Alert.alert('Invalid Code', 'This promo code is not valid.');
    }
  };

  const handleBook = async () => {
    setLoading(true);
    try {
      await new Promise((r) => setTimeout(r, 1500));
      navigation.reset({ index: 0, routes: [{ name: 'HireSuccess' }] });
    } catch {
      Alert.alert('Booking Failed', 'Could not complete your booking. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.back}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Confirm Booking</Text>
        <View style={{ width: 32 }} />
      </View>

      {/* Vehicle card */}
      <View style={styles.vehicleCard}>
        <Text style={styles.vehicleIcon}>{vehicle?.icon}</Text>
        <View style={styles.vehicleInfo}>
          <Text style={styles.vehicleName}>{vehicle?.name}</Text>
          <Text style={styles.vehicleDesc}>{vehicle?.description}</Text>
          <Text style={styles.vehicleSeats}>👥 Up to {vehicle?.seats} passengers</Text>
        </View>
        <View style={styles.tripBadge}>
          <Text style={styles.tripBadgeText}>
            {hireBooking.tripMode === 'long' ? '🗺️ Long Hire' : '⚡ Short Trip'}
          </Text>
        </View>
      </View>

      {/* Trip details */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Trip Details</Text>
        <View style={styles.detailRow}>
          <Text style={styles.detailIcon}>📍</Text>
          <View style={styles.detailInfo}>
            <Text style={styles.detailLabel}>From</Text>
            <Text style={styles.detailValue}>{hireBooking.pickup.address}</Text>
          </View>
        </View>
        <View style={styles.detailDivider} />
        <View style={styles.detailRow}>
          <Text style={styles.detailIcon}>🏁</Text>
          <View style={styles.detailInfo}>
            <Text style={styles.detailLabel}>To</Text>
            <Text style={styles.detailValue}>{hireBooking.destination.address}</Text>
          </View>
        </View>
        <View style={styles.detailDivider} />
        <View style={styles.detailRow}>
          <Text style={styles.detailIcon}>📅</Text>
          <View style={styles.detailInfo}>
            <Text style={styles.detailLabel}>Date & Time</Text>
            <Text style={styles.detailValue}>{hireBooking.startDate} at {hireBooking.startTime}</Text>
          </View>
        </View>
        {hireBooking.tripMode === 'long' && (
          <>
            <View style={styles.detailDivider} />
            <View style={styles.detailRow}>
              <Text style={styles.detailIcon}>🗓️</Text>
              <View style={styles.detailInfo}>
                <Text style={styles.detailLabel}>Duration</Text>
                <Text style={styles.detailValue}>{hireBooking.days} {hireBooking.days === 1 ? 'day' : 'days'}</Text>
              </View>
            </View>
          </>
        )}
        <View style={styles.detailDivider} />
        <View style={styles.detailRow}>
          <Text style={styles.detailIcon}>👥</Text>
          <View style={styles.detailInfo}>
            <Text style={styles.detailLabel}>Passengers</Text>
            <Text style={styles.detailValue}>{hireBooking.passengers}</Text>
          </View>
        </View>
        {hireBooking.notes ? (
          <>
            <View style={styles.detailDivider} />
            <View style={styles.detailRow}>
              <Text style={styles.detailIcon}>📝</Text>
              <View style={styles.detailInfo}>
                <Text style={styles.detailLabel}>Notes</Text>
                <Text style={styles.detailValue}>{hireBooking.notes}</Text>
              </View>
            </View>
          </>
        ) : null}
      </View>

      {/* Payment method */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Payment Method</Text>
        {[
          { id: 'momo', label: 'Mobile Money', icon: '📱' },
          { id: 'wallet', label: 'MABS Wallet', icon: '💜' },
          { id: 'cash', label: 'Cash to Driver', icon: '💵' },
        ].map((m) => (
          <TouchableOpacity
            key={m.id}
            style={[styles.payRow, payMethod === m.id && styles.payRowActive]}
            onPress={() => setPayMethod(m.id as any)}>
            <Text style={styles.payIcon}>{m.icon}</Text>
            <Text style={[styles.payLabel, payMethod === m.id && styles.payLabelActive]}>{m.label}</Text>
            <View style={[styles.radio, payMethod === m.id && styles.radioActive]}>
              {payMethod === m.id && <View style={styles.radioDot} />}
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {/* Promo */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Promo Code</Text>
        {!promoApplied ? (
          <View style={styles.promoRow}>
            <TextInput
              style={styles.promoInput}
              placeholder="Enter promo code"
              value={promoCode}
              onChangeText={setPromoCode}
              autoCapitalize="characters"
            />
            <TouchableOpacity style={styles.promoBtn} onPress={applyPromo}>
              <Text style={styles.promoBtnText}>Apply</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.promoApplied}>
            <Text style={styles.promoAppliedText}>✅ GH₵{hireBooking.promoDiscount} discount applied</Text>
          </View>
        )}
      </View>

      {/* Price breakdown */}
      <View style={styles.priceCard}>
        <Text style={styles.priceTitle}>Price Breakdown</Text>
        <View style={styles.priceRow}>
          <Text style={styles.priceLabel}>
            {hireBooking.tripMode === 'long'
              ? `GH₵${vehicle?.pricePerDay} × ${hireBooking.days} days`
              : `Base fare + ${hireBooking.estimatedKm}km`}
          </Text>
          <Text style={styles.priceValue}>GH₵{hireBooking.estimatedPrice.toFixed(0)}</Text>
        </View>
        {hireBooking.promoDiscount > 0 && (
          <View style={styles.priceRow}>
            <Text style={[styles.priceLabel, { color: '#388E3C' }]}>Promo discount</Text>
            <Text style={[styles.priceValue, { color: '#388E3C' }]}>−GH₵{hireBooking.promoDiscount}</Text>
          </View>
        )}
        <View style={[styles.priceRow, styles.priceTotalRow]}>
          <Text style={styles.priceTotalLabel}>Total</Text>
          <Text style={styles.priceTotalValue}>GH₵{finalPrice.toFixed(0)}</Text>
        </View>
        <Text style={styles.priceNote}>Fuel included · Driver provided · Price may vary slightly</Text>
      </View>

      <TouchableOpacity style={styles.btn} onPress={handleBook} disabled={loading}>
        {loading
          ? <ActivityIndicator color={COLORS.white} />
          : <Text style={styles.btnText}>Confirm & Book — GH₵{finalPrice.toFixed(0)}</Text>}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingBottom: 40 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: COLORS.white, paddingHorizontal: 20, paddingTop: 52, paddingBottom: 16,
    borderBottomWidth: 1, borderBottomColor: COLORS.lightGray,
  },
  back: { fontSize: 24, color: COLORS.primary, fontWeight: '700' },
  title: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  vehicleCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white,
    margin: 16, borderRadius: 16, padding: 16, gap: 12,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  vehicleIcon: { fontSize: 40 },
  vehicleInfo: { flex: 1 },
  vehicleName: { fontSize: 17, fontWeight: '800', color: COLORS.text },
  vehicleDesc: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
  vehicleSeats: { fontSize: 12, color: COLORS.primary, marginTop: 4, fontWeight: '600' },
  tripBadge: { backgroundColor: '#FFF3CC', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  tripBadgeText: { fontSize: 12, color: COLORS.primary, fontWeight: '700' },
  card: {
    backgroundColor: COLORS.white, borderRadius: 16, padding: 16,
    marginHorizontal: 16, marginBottom: 14,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: 14 },
  detailRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 4 },
  detailIcon: { fontSize: 18, marginTop: 2 },
  detailInfo: { flex: 1 },
  detailLabel: { fontSize: 11, color: COLORS.textLight, marginBottom: 2 },
  detailValue: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  detailDivider: { height: 1, backgroundColor: COLORS.lightGray, marginVertical: 8, marginLeft: 30 },
  payRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 12, borderRadius: 10, paddingHorizontal: 8, marginBottom: 4,
  },
  payRowActive: { backgroundColor: '#FFF3CC' },
  payIcon: { fontSize: 22 },
  payLabel: { flex: 1, fontSize: 15, color: COLORS.text, fontWeight: '500' },
  payLabelActive: { color: COLORS.primary, fontWeight: '700' },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: COLORS.lightGray, justifyContent: 'center', alignItems: 'center' },
  radioActive: { borderColor: COLORS.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.primary },
  promoRow: { flexDirection: 'row', gap: 8 },
  promoInput: {
    flex: 1, borderWidth: 1.5, borderColor: COLORS.lightGray, borderRadius: 10,
    paddingHorizontal: 12, height: 46, fontSize: 14, color: COLORS.text,
  },
  promoBtn: { backgroundColor: COLORS.primary, borderRadius: 10, paddingHorizontal: 18, justifyContent: 'center' },
  promoBtnText: { color: COLORS.white, fontWeight: '700', fontSize: 14 },
  promoApplied: { backgroundColor: '#E8F5E9', borderRadius: 10, padding: 12 },
  promoAppliedText: { color: '#388E3C', fontWeight: '600', fontSize: 14 },
  priceCard: {
    backgroundColor: '#FFF3CC', borderRadius: 16, padding: 16,
    marginHorizontal: 16, marginBottom: 14,
  },
  priceTitle: { fontSize: 15, fontWeight: '700', color: COLORS.primary, marginBottom: 12 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  priceLabel: { fontSize: 13, color: COLORS.textLight },
  priceValue: { fontSize: 13, fontWeight: '600', color: COLORS.text },
  priceTotalRow: { borderTopWidth: 1, borderTopColor: COLORS.primary, paddingTop: 10, marginTop: 4 },
  priceTotalLabel: { fontSize: 16, fontWeight: '700', color: COLORS.primary },
  priceTotalValue: { fontSize: 24, fontWeight: '900', color: COLORS.primary },
  priceNote: { fontSize: 11, color: COLORS.textLight, marginTop: 8, fontStyle: 'italic' },
  btn: {
    backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 18,
    alignItems: 'center', marginHorizontal: 16,
  },
  btnText: { color: COLORS.white, fontSize: 16, fontWeight: '800' },
});
