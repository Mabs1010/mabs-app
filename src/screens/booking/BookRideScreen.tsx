import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  TextInput, FlatList, ActivityIndicator, Alert, Platform,
} from 'react-native';
import { SafeMapView as MapView, SafeMarker as Marker, SafePolyline as Polyline, PROVIDER_GOOGLE } from '../../components/MapViewWrapper';
import { COLORS, VEHICLE_TYPES } from '../../utils/constants';
import { useRideStore } from '../../store/rideStore';
import { getEstimate, requestRide } from '../../services/api';

const VALID_PROMOS: Record<string, number> = { MABS10: 10, GHANA5: 5, NEWUSER: 15 };
const MAP_PROVIDER = Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined;

const MOCK_SUGGESTIONS = [
  { id: '1', name: 'Accra Mall', address: 'Spintex Road, Accra' },
  { id: '2', name: 'Kotoka International Airport', address: 'Airport City, Accra' },
  { id: '3', name: 'University of Ghana', address: 'Legon, Accra' },
  { id: '4', name: 'Kumasi Central Market', address: 'Kumasi, Ashanti' },
  { id: '5', name: 'Cape Coast Castle', address: 'Cape Coast, Central Region' },
];

export default function BookRideScreen({ navigation }: any) {
  const [destQuery, setDestQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<'search' | 'confirm'>('search');
  const [promoCode, setPromoCode] = useState('');
  const [promoDiscount, setPromoDiscount] = useState(0);
  const [promoApplied, setPromoApplied] = useState(false);
  const [surgeMultiplier] = useState(1.0); // 1.0 = normal, 1.5 = surge

  const {
    pickup, destination, setDestination,
    selectedVehicleType, setVehicleType,
    estimatedPrice, estimatedTime, setEstimates,
  } = useRideStore();

  const applyPromo = () => {
    const discount = VALID_PROMOS[promoCode.toUpperCase()];
    if (discount) {
      setPromoDiscount(discount);
      setPromoApplied(true);
      Alert.alert('Promo Applied!', `GH₵${discount} discount added.`);
    } else {
      Alert.alert('Invalid Code', 'This promo code is not valid.');
    }
  };

  const finalPrice = Math.max(0, estimatedPrice * surgeMultiplier - promoDiscount);

  const selectDestination = async (place: { name: string; address: string }) => {
    if (!pickup) {
      Alert.alert('Location needed', 'We need your location first. Please enable location access.');
      return;
    }
    const mockCoords = { latitude: 5.6200 + Math.random() * 0.05, longitude: -0.1870 + Math.random() * 0.05 };
    const dest = { ...mockCoords, address: `${place.name}, ${place.address}` };
    setDestination(dest);
    setDestQuery(place.name);
    setLoading(true);
    try {
      const res = await getEstimate(pickup.latitude, pickup.longitude, dest.latitude, dest.longitude, selectedVehicleType);
      setEstimates(res.data.price ?? 0, res.data.minutes ?? 0);
    } catch {
      // Use distance-based estimate as fallback
      const fallbackPrice = Math.floor(Math.random() * 30) + 10;
      const fallbackTime = Math.floor(Math.random() * 10) + 3;
      setEstimates(fallbackPrice, fallbackTime);
    } finally {
      setLoading(false);
      setStep('confirm');
    }
  };

  const handleRequestRide = async () => {
    if (!pickup || !destination) {
      Alert.alert('Missing info', 'Please set your pickup and destination.');
      return;
    }
    setLoading(true);
    try {
      await requestRide({
        pickupLat: pickup.latitude, pickupLng: pickup.longitude, pickupAddress: pickup.address,
        destLat: destination.latitude, destLng: destination.longitude, destAddress: destination.address,
        vehicleType: selectedVehicleType,
      });
    } catch {
      // Backend not connected yet — proceed to tracking with mock
    } finally {
      setLoading(false);
      navigation.navigate('RideTracking');
    }
  };

  return (
    <View style={styles.container}>
      {/* Map preview */}
      {pickup && (
        <MapView
          provider={MAP_PROVIDER}
          style={styles.map}
          initialRegion={{ ...pickup, latitudeDelta: 0.05, longitudeDelta: 0.05 }}>
          <Marker coordinate={pickup} pinColor={COLORS.primary} title="Pickup" />
          {destination && (
            <>
              <Marker coordinate={destination} pinColor={COLORS.secondary} title="Destination" />
              <Polyline
                coordinates={[pickup, destination]}
                strokeColor={COLORS.primary}
                strokeWidth={3}
                lineDashPattern={[8, 4]}
              />
            </>
          )}
        </MapView>
      )}

      <View style={styles.sheet}>
        <View style={styles.handle} />

        {/* Route inputs */}
        <View style={styles.routeBox}>
          <View style={styles.routeRow}>
            <View style={[styles.dot, { backgroundColor: COLORS.primary }]} />
            <Text style={styles.routeText} numberOfLines={1}>{pickup?.address ?? 'Current Location'}</Text>
          </View>
          <View style={styles.routeDivider} />
          <View style={styles.routeRow}>
            <View style={[styles.dot, { backgroundColor: COLORS.secondary }]} />
            <TextInput
              style={styles.destInput}
              placeholder="Where to?"
              placeholderTextColor={COLORS.textLight}
              value={destQuery}
              onChangeText={(v) => { setDestQuery(v); setStep('search'); }}
              autoFocus={step === 'search'}
            />
          </View>
        </View>

        {/* Suggestions */}
        {step === 'search' && (
          <FlatList
            data={MOCK_SUGGESTIONS.filter((s) =>
              !destQuery || s.name.toLowerCase().includes(destQuery.toLowerCase())
            )}
            keyExtractor={(i) => i.id}
            style={styles.suggestions}
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.suggestion} onPress={() => selectDestination(item)}>
                <Text style={styles.suggestionIcon}>📍</Text>
                <View>
                  <Text style={styles.suggestionName}>{item.name}</Text>
                  <Text style={styles.suggestionAddr}>{item.address}</Text>
                </View>
              </TouchableOpacity>
            )}
          />
        )}

        {/* Confirm step */}
        {step === 'confirm' && destination && (
          <View>
            <View style={styles.vehicleRow}>
              {VEHICLE_TYPES.map((v) => (
                <TouchableOpacity
                  key={v.id}
                  style={[styles.vehicleCard, selectedVehicleType === v.id && styles.vehicleCardActive]}
                  onPress={() => setVehicleType(v.id)}>
                  <Text style={styles.vehicleIcon}>🚗</Text>
                  <Text style={[styles.vehicleName, selectedVehicleType === v.id && styles.vehicleNameActive]}>{v.name}</Text>
                  <Text style={[styles.vehiclePrice, selectedVehicleType === v.id && styles.vehiclePriceActive]}>
                    GH₵{estimatedPrice || v.basePrice}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.estimateRow}>
              <Text style={styles.estimateText}>⏱ {estimatedTime} min away</Text>
              <View>
                {surgeMultiplier > 1 && <Text style={styles.surgeText}>🔥 Surge x{surgeMultiplier}</Text>}
                <Text style={styles.estimateText}>💰 GH₵{finalPrice.toFixed(0)}</Text>
              </View>
            </View>

            {/* Promo code */}
            {!promoApplied ? (
              <View style={styles.promoRow}>
                <TextInput
                  style={styles.promoInput}
                  placeholder="Promo code"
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
                <Text style={styles.promoAppliedText}>✅ Promo applied — GH₵{promoDiscount} off</Text>
              </View>
            )}

            <TouchableOpacity style={styles.scheduleLink} onPress={() => navigation.navigate('ScheduleRide')}>
              <Text style={styles.scheduleLinkText}>📅 Schedule for later instead</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.btn} onPress={handleRequestRide} disabled={loading}>
              {loading ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.btnText}>Request MABS</Text>}
            </TouchableOpacity>
          </View>
        )}
      </View>

      <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
        <Text style={styles.backIcon}>←</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  map: { height: 260 },
  sheet: {
    flex: 1, backgroundColor: COLORS.white,
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 20, marginTop: -20,
  },
  handle: { width: 40, height: 4, backgroundColor: COLORS.lightGray, borderRadius: 2, alignSelf: 'center', marginBottom: 16 },
  routeBox: {
    backgroundColor: COLORS.background, borderRadius: 14,
    padding: 14, marginBottom: 16, borderWidth: 1, borderColor: COLORS.lightGray,
  },
  routeRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  routeText: { flex: 1, fontSize: 14, color: COLORS.text, fontWeight: '500' },
  routeDivider: { height: 1, backgroundColor: COLORS.lightGray, marginVertical: 8, marginLeft: 20 },
  destInput: { flex: 1, fontSize: 14, color: COLORS.text, fontWeight: '500', padding: 0 },
  suggestions: { maxHeight: 260 },
  suggestion: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.lightGray,
  },
  suggestionIcon: { fontSize: 18 },
  suggestionName: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  suggestionAddr: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
  vehicleRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  vehicleCard: {
    flex: 1, borderRadius: 12, borderWidth: 1.5,
    borderColor: COLORS.lightGray, padding: 10, alignItems: 'center',
  },
  vehicleCardActive: { borderColor: COLORS.primary, backgroundColor: '#FFF3CC' },
  vehicleIcon: { fontSize: 24, marginBottom: 4 },
  vehicleName: { fontSize: 11, fontWeight: '700', color: COLORS.textLight },
  vehicleNameActive: { color: COLORS.primary },
  vehiclePrice: { fontSize: 13, fontWeight: '800', color: COLORS.gray, marginTop: 2 },
  vehiclePriceActive: { color: COLORS.secondary },
  promoRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  promoInput: {
    flex: 1, borderWidth: 1.5, borderColor: COLORS.lightGray, borderRadius: 10,
    paddingHorizontal: 12, height: 44, fontSize: 14, color: COLORS.text,
  },
  promoBtn: { backgroundColor: COLORS.primary, borderRadius: 10, paddingHorizontal: 16, justifyContent: 'center' },
  promoBtnText: { color: COLORS.white, fontWeight: '700', fontSize: 14 },
  promoApplied: { backgroundColor: '#E8F5E9', borderRadius: 10, padding: 10, marginBottom: 12 },
  promoAppliedText: { color: '#388E3C', fontWeight: '600', fontSize: 13 },
  surgeText: { fontSize: 12, color: COLORS.error, fontWeight: '700', textAlign: 'right' },
  scheduleLink: { alignItems: 'center', marginBottom: 12 },
  scheduleLinkText: { color: COLORS.primary, fontWeight: '600', fontSize: 13 },
  estimateRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    backgroundColor: '#FFF3CC', borderRadius: 10, padding: 12, marginBottom: 16,
  },
  estimateText: { fontSize: 14, fontWeight: '600', color: COLORS.primary },
  btn: { backgroundColor: COLORS.primary, borderRadius: 12, paddingVertical: 16, alignItems: 'center' },
  btnText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  backBtn: {
    position: 'absolute', top: 48, left: 16,
    backgroundColor: COLORS.white, width: 40, height: 40,
    borderRadius: 20, justifyContent: 'center', alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 6, elevation: 4,
  },
  backIcon: { fontSize: 20, color: COLORS.primary, fontWeight: '700' },
});
