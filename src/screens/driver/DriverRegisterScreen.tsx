import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  TextInput, ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { COLORS, VEHICLE_TYPES, ID_TYPES } from '../../utils/constants';

const STEPS = ['Personal Info', 'Vehicle Info', 'Documents'];

export default function DriverRegisterScreen({ navigation }: any) {
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: '', phone: '', email: '',
    idType: 'ghana_card', idNumber: '',
    licenseNumber: '', vehicleType: 'saloon',
    vehicleMake: '', vehicleModel: '', vehicleYear: '',
    vehicleColor: '', plateNumber: '',
    idPhoto: '', licensePhoto: '', vehiclePhoto: '',
  });

  const update = (key: string, val: string) => setForm((f) => ({ ...f, [key]: val }));

  const pickImage = async (field: string) => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });
    if (!result.canceled) update(field, result.assets[0].uri);
  };

  const handleNext = () => {
    if (step === 0 && (!form.name || !form.phone)) {
      Alert.alert('Required', 'Please fill in your name and phone number.');
      return;
    }
    if (step === 1 && (!form.vehicleMake || !form.plateNumber)) {
      Alert.alert('Required', 'Please fill in vehicle make and plate number.');
      return;
    }
    if (step < 2) setStep(step + 1);
    else handleSubmit();
  };

  const handleSubmit = async () => {
    setLoading(true);
    await new Promise((r) => setTimeout(r, 1500));
    setLoading(false);
    Alert.alert(
      '🎉 Application Submitted!',
      'Your driver application is under review. We\'ll notify you within 24 hours.',
      [{ text: 'OK', onPress: () => navigation.navigate('Welcome') }]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => step > 0 ? setStep(step - 1) : navigation.goBack()}>
          <Text style={styles.back}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Become a Driver</Text>
        <View style={{ width: 32 }} />
      </View>

      {/* Step indicator */}
      <View style={styles.stepsRow}>
        {STEPS.map((s, i) => (
          <View key={s} style={styles.stepItem}>
            <View style={[styles.stepCircle, i <= step && styles.stepCircleActive]}>
              <Text style={[styles.stepNum, i <= step && styles.stepNumActive]}>
                {i < step ? '✓' : i + 1}
              </Text>
            </View>
            <Text style={[styles.stepLabel, i === step && styles.stepLabelActive]}>{s}</Text>
          </View>
        ))}
      </View>

      {/* Step 0 — Personal Info */}
      {step === 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Personal Information</Text>
          <Text style={styles.label}>Full Name *</Text>
          <TextInput style={styles.input} placeholder="e.g. Kofi Asante" value={form.name} onChangeText={(v) => update('name', v)} />
          <Text style={styles.label}>Phone Number *</Text>
          <View style={styles.phoneRow}>
            <View style={styles.prefix}><Text style={styles.prefixText}>🇬🇭 +233</Text></View>
            <TextInput style={styles.phoneInput} placeholder="XX XXX XXXX" keyboardType="phone-pad" value={form.phone} onChangeText={(v) => update('phone', v)} />
          </View>
          <Text style={styles.label}>Email</Text>
          <TextInput style={styles.input} placeholder="you@email.com" keyboardType="email-address" autoCapitalize="none" value={form.email} onChangeText={(v) => update('email', v)} />
          <Text style={styles.label}>ID Type *</Text>
          <View style={styles.idTypeRow}>
            {ID_TYPES.map((id) => (
              <TouchableOpacity key={id.value} style={[styles.idTypeBtn, form.idType === id.value && styles.idTypeBtnActive]} onPress={() => update('idType', id.value)}>
                <Text style={[styles.idTypeBtnText, form.idType === id.value && styles.idTypeBtnTextActive]}>{id.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.label}>ID Number *</Text>
          <TextInput style={styles.input} placeholder={form.idType === 'ghana_card' ? 'GHA-XXXXXXXXX-X' : 'Voter ID Number'} autoCapitalize="characters" value={form.idNumber} onChangeText={(v) => update('idNumber', v)} />
          <Text style={styles.label}>Driver's License Number *</Text>
          <TextInput style={styles.input} placeholder="License number" autoCapitalize="characters" value={form.licenseNumber} onChangeText={(v) => update('licenseNumber', v)} />
        </View>
      )}

      {/* Step 1 — Vehicle Info */}
      {step === 1 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Vehicle Information</Text>
          <Text style={styles.label}>Vehicle Type *</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
            {VEHICLE_TYPES.map((v) => (
              <TouchableOpacity key={v.id} style={[styles.vehicleChip, form.vehicleType === v.id && styles.vehicleChipActive]} onPress={() => update('vehicleType', v.id)}>
                <Text style={styles.vehicleChipIcon}>{v.icon}</Text>
                <Text style={[styles.vehicleChipText, form.vehicleType === v.id && styles.vehicleChipTextActive]}>{v.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <Text style={styles.label}>Make (Brand) *</Text>
          <TextInput style={styles.input} placeholder="e.g. Toyota" value={form.vehicleMake} onChangeText={(v) => update('vehicleMake', v)} />
          <Text style={styles.label}>Model *</Text>
          <TextInput style={styles.input} placeholder="e.g. Corolla" value={form.vehicleModel} onChangeText={(v) => update('vehicleModel', v)} />
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Year *</Text>
              <TextInput style={styles.input} placeholder="e.g. 2021" keyboardType="numeric" value={form.vehicleYear} onChangeText={(v) => update('vehicleYear', v)} />
            </View>
            <View style={{ width: 12 }} />
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Color *</Text>
              <TextInput style={styles.input} placeholder="e.g. White" value={form.vehicleColor} onChangeText={(v) => update('vehicleColor', v)} />
            </View>
          </View>
          <Text style={styles.label}>Plate Number *</Text>
          <TextInput style={styles.input} placeholder="e.g. GR-1234-21" autoCapitalize="characters" value={form.plateNumber} onChangeText={(v) => update('plateNumber', v)} />
        </View>
      )}

      {/* Step 2 — Documents */}
      {step === 2 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Upload Documents</Text>
          <Text style={styles.docNote}>All documents are securely stored and only used for verification.</Text>
          {[
            { field: 'idPhoto', label: 'Ghana Card / Voter\'s ID Photo', icon: '🪪' },
            { field: 'licensePhoto', label: 'Driver\'s License Photo', icon: '📋' },
            { field: 'vehiclePhoto', label: 'Vehicle Photo', icon: '🚗' },
          ].map((doc) => (
            <TouchableOpacity key={doc.field} style={[styles.uploadBtn, (form as any)[doc.field] && styles.uploadBtnDone]} onPress={() => pickImage(doc.field)}>
              <Text style={styles.uploadIcon}>{(form as any)[doc.field] ? '✅' : doc.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.uploadLabel}>{doc.label}</Text>
                <Text style={styles.uploadSub}>{(form as any)[doc.field] ? 'Photo uploaded' : 'Tap to upload'}</Text>
              </View>
              <Text style={styles.uploadArrow}>›</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <TouchableOpacity style={[styles.nextBtn, loading && styles.nextBtnDisabled]} onPress={handleNext} disabled={loading}>
        {loading ? <ActivityIndicator color={COLORS.white} /> : (
          <Text style={styles.nextBtnText}>{step === 2 ? 'Submit Application' : 'Continue'}</Text>
        )}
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
  stepsRow: { flexDirection: 'row', justifyContent: 'center', padding: 20, gap: 8 },
  stepItem: { alignItems: 'center', flex: 1 },
  stepCircle: { width: 32, height: 32, borderRadius: 16, backgroundColor: COLORS.lightGray, justifyContent: 'center', alignItems: 'center', marginBottom: 4 },
  stepCircleActive: { backgroundColor: COLORS.primary },
  stepNum: { fontSize: 13, fontWeight: '700', color: COLORS.textLight },
  stepNumActive: { color: COLORS.white },
  stepLabel: { fontSize: 10, color: COLORS.textLight, textAlign: 'center' },
  stepLabelActive: { color: COLORS.primary, fontWeight: '700' },
  card: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, marginHorizontal: 16, marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 14 },
  label: { fontSize: 12, fontWeight: '600', color: COLORS.text, marginBottom: 6, marginTop: 12 },
  input: { borderWidth: 1.5, borderColor: COLORS.lightGray, borderRadius: 10, paddingHorizontal: 12, height: 48, fontSize: 14, color: COLORS.text },
  phoneRow: { flexDirection: 'row', borderWidth: 1.5, borderColor: COLORS.lightGray, borderRadius: 10, overflow: 'hidden' },
  prefix: { backgroundColor: COLORS.lightGray, paddingHorizontal: 12, justifyContent: 'center' },
  prefixText: { fontSize: 13, fontWeight: '600', color: COLORS.primary },
  phoneInput: { flex: 1, paddingHorizontal: 12, fontSize: 14, color: COLORS.text, height: 48 },
  idTypeRow: { flexDirection: 'row', gap: 10 },
  idTypeBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, borderWidth: 1.5, borderColor: COLORS.lightGray, alignItems: 'center' },
  idTypeBtnActive: { borderColor: COLORS.primary, backgroundColor: '#FFF3CC' },
  idTypeBtnText: { fontSize: 13, color: COLORS.textLight, fontWeight: '600' },
  idTypeBtnTextActive: { color: COLORS.primary },
  row: { flexDirection: 'row' },
  vehicleChip: { borderRadius: 10, borderWidth: 1.5, borderColor: COLORS.lightGray, padding: 10, alignItems: 'center', marginRight: 8, minWidth: 80 },
  vehicleChipActive: { borderColor: COLORS.primary, backgroundColor: '#FFF3CC' },
  vehicleChipIcon: { fontSize: 24, marginBottom: 4 },
  vehicleChipText: { fontSize: 10, color: COLORS.textLight, fontWeight: '600', textAlign: 'center' },
  vehicleChipTextActive: { color: COLORS.primary },
  docNote: { fontSize: 12, color: COLORS.textLight, marginBottom: 14, lineHeight: 18 },
  uploadBtn: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1.5, borderColor: COLORS.lightGray, borderRadius: 12, padding: 14, marginBottom: 10 },
  uploadBtnDone: { borderColor: COLORS.primary, backgroundColor: '#FFF3CC' },
  uploadIcon: { fontSize: 24 },
  uploadLabel: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  uploadSub: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
  uploadArrow: { fontSize: 20, color: COLORS.textLight },
  nextBtn: { backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginHorizontal: 16 },
  nextBtnDisabled: { opacity: 0.6 },
  nextBtnText: { color: COLORS.white, fontSize: 16, fontWeight: '800' },
});
