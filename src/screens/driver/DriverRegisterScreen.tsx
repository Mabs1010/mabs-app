import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { VEHICLE_TYPES, ID_TYPES } from '../../utils/constants';
import {
  Alert, AppBar, Button, Card, Chip, colors, GhanaFlag, Icon, IconName, IconTile, radius, Row, Screen, Segmented,
  space, TextField, Txt,
} from '../../ui';
import { normalizeGhanaPhone } from '../../utils/phone';
import { DEMO_FALLBACKS } from '../../utils/devMode';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { driverSendOTP, registerDriver } from '../../services/api';
import { fromApiUser, useAuthStore } from '../../store/authStore';

/** Document photos picked during the application; uploaded once the account exists. */
export const PENDING_DOCS_KEY = 'pending_driver_docs';

const STEPS = ['About you', 'Your vehicle', 'Documents'];

const DOCS: { field: 'idPhoto' | 'licensePhoto' | 'vehiclePhoto'; label: string; icon: IconName }[] = [
  { field: 'idPhoto', label: "Ghana Card or Voter's ID", icon: 'id-card' },
  { field: 'licensePhoto', label: "Driver's licence", icon: 'clipboard' },
  { field: 'vehiclePhoto', label: 'Photo of your vehicle', icon: 'car' },
];

export default function DriverRegisterScreen({ navigation, route }: any) {
  // Arriving from driver sign-in with an unknown number: the phone is already verified.
  const verifiedPhone: string | undefined = route?.params?.phone;
  const registrationToken: string | undefined = route?.params?.registrationToken;
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: '', phone: verifiedPhone ? verifiedPhone.replace('+233', '') : '', email: '',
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
      mediaTypes: ['images'], // MediaTypeOptions is deprecated in recent Expo SDKs
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]) update(field, result.assets[0].uri);
  };

  // Every field marked * is now actually required (before, only name/phone and
  // make/plate were checked, so incomplete applications could be "submitted").
  const handleNext = () => {
    if (step === 0) {
      if (!form.name.trim() || !form.idNumber.trim() || !form.licenseNumber.trim()) {
        Alert.alert('Required', 'Please fill in your name, ID number and driver\'s license number.');
        return;
      }
      if (!verifiedPhone && !normalizeGhanaPhone(form.phone)) {
        Alert.alert('Invalid Number', 'Enter a valid Ghana phone number, e.g. 024 123 4567');
        return;
      }
    }
    if (step === 1) {
      if (!form.vehicleMake.trim() || !form.vehicleModel.trim() || !form.vehicleColor.trim() || !form.plateNumber.trim()) {
        Alert.alert('Required', 'Please fill in vehicle make, model, colour and plate number.');
        return;
      }
      const year = parseInt(form.vehicleYear, 10);
      if (!year || year < 1990 || year > new Date().getFullYear() + 1) {
        Alert.alert('Invalid year', 'Please enter a valid vehicle year, e.g. 2018.');
        return;
      }
    }
    if (step === 2 && (!form.idPhoto || !form.licensePhoto || !form.vehiclePhoto)) {
      Alert.alert('Documents required', 'Please upload all three documents.');
      return;
    }
    if (step < 2) setStep(step + 1);
    else handleSubmit();
  };

  // TODO(upgrade): send to /auth/driver/register (after OTP) with a multipart
  // upload of the documents. Until then, release builds must not pretend the
  // application was received.
  const handleSubmit = async () => {
    const phone = verifiedPhone ?? normalizeGhanaPhone(form.phone);
    if (!phone) { Alert.alert('Check your number', 'Enter a valid Ghana phone number.'); return; }
    const details = {
      name: form.name.trim(),
      email: form.email.trim() || undefined,
      idType: form.idType,
      idNumber: form.idNumber.trim().toUpperCase(),
      licenseNumber: form.licenseNumber.trim().toUpperCase(),
      vehicle: {
        vehicleType: form.vehicleType,
        make: form.vehicleMake.trim(),
        model: form.vehicleModel.trim(),
        year: parseInt(form.vehicleYear, 10),
        color: form.vehicleColor.trim(),
        plateNumber: form.plateNumber.trim().toUpperCase(),
      },
    };
    // Keep the document photos so they can be uploaded right after sign-up.
    await AsyncStorage.setItem(PENDING_DOCS_KEY, JSON.stringify({
      id_document: form.idPhoto, license: form.licensePhoto, vehicle_photo: form.vehiclePhoto,
    })).catch(() => {});
    setLoading(true);
    try {
      if (registrationToken && verifiedPhone) {
        const reg = await registerDriver({ ...details, phone, registrationToken });
        await useAuthStore.getState().setUser(fromApiUser(reg.data.driver, 'driver'), reg.data.token);
      } else {
        await driverSendOTP(phone);
        navigation.navigate('OTP', { phone, mode: 'driver', pendingDriverRegistration: details });
      }
    } catch (err: any) {
      if (!err?.response && DEMO_FALLBACKS) {
        Alert.alert('Application submitted (demo)', "The backend isn't running, so nothing was saved.",
          [{ text: 'OK', onPress: () => navigation.navigate('Welcome', undefined, { pop: true }) }]);
      } else {
        Alert.alert("Couldn't submit your application", err?.response?.data?.error ?? 'Check your connection and try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen
      width="narrow"
      header={<AppBar title="Drive with MABS" subtitle={`Step ${step + 1} of 3 · ${STEPS[step]}`} onBack={() => (step > 0 ? setStep(step - 1) : navigation.goBack())} />}
      footer={<Button title={step === 2 ? 'Submit application' : 'Continue'} iconRight={step === 2 ? undefined : 'forward'} onPress={handleNext} loading={loading} />}>
      <View style={styles.progress}>
        {STEPS.map((label, i) => <View key={label} style={[styles.seg, i <= step && { backgroundColor: colors.gold }]} />)}
      </View>

      {step === 0 && (
        <View style={styles.form}>
          <TextField label="Full name" placeholder="e.g. Kofi Asante" value={form.name} onChangeText={(v) => update('name', v)} />
          <TextField label="Phone number" placeholder="24 123 4567" keyboardType="phone-pad" value={form.phone} onChangeText={(v) => update('phone', v)} editable={!verifiedPhone}
            prefix={<Row gap={6}><GhanaFlag width={20} /><Txt variant="bodyStrong">+233</Txt></Row>} />
          <TextField label="Email (optional)" placeholder="you@email.com" keyboardType="email-address" autoCapitalize="none" value={form.email} onChangeText={(v) => update('email', v)} />
          <View style={{ gap: 6 }}>
            <Txt variant="smallStrong" color={colors.inkSoft}>ID type</Txt>
            <Segmented options={ID_TYPES.map((i) => ({ value: i.value, label: i.label }))} value={form.idType} onChange={(v) => update('idType', v)} />
          </View>
          <TextField label="ID number" placeholder={form.idType === 'ghana_card' ? 'GHA-XXXXXXXXX-X' : 'Voter ID number'} autoCapitalize="characters" value={form.idNumber} onChangeText={(v) => update('idNumber', v)} />
          <TextField label="Driver's licence number" placeholder="Licence number" autoCapitalize="characters" value={form.licenseNumber} onChangeText={(v) => update('licenseNumber', v)} />
        </View>
      )}

      {step === 1 && (
        <View style={styles.form}>
          <View style={{ gap: 6 }}>
            <Txt variant="smallStrong" color={colors.inkSoft}>Vehicle type</Txt>
            <View style={styles.chips}>
              {VEHICLE_TYPES.map((v) => (
                <Chip key={v.id} icon={v.icon} label={v.name} selected={form.vehicleType === v.id} onPress={() => update('vehicleType', v.id)} />
              ))}
            </View>
          </View>
          <Row gap={space.sm} align="flex-start">
            <TextField label="Make" placeholder="Toyota" value={form.vehicleMake} onChangeText={(v) => update('vehicleMake', v)} style={{ flex: 1 }} />
            <TextField label="Model" placeholder="Corolla" value={form.vehicleModel} onChangeText={(v) => update('vehicleModel', v)} style={{ flex: 1 }} />
          </Row>
          <Row gap={space.sm} align="flex-start">
            <TextField label="Year" placeholder="2021" keyboardType="numeric" maxLength={4} value={form.vehicleYear} onChangeText={(v) => update('vehicleYear', v)} style={{ flex: 1 }} />
            <TextField label="Colour" placeholder="White" value={form.vehicleColor} onChangeText={(v) => update('vehicleColor', v)} style={{ flex: 1 }} />
          </Row>
          <TextField label="Plate number" placeholder="GR-1234-21" autoCapitalize="characters" value={form.plateNumber} onChangeText={(v) => update('plateNumber', v)} />
        </View>
      )}

      {step === 2 && (
        <View style={styles.form}>
          <Card variant="tinted" style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center', padding: space.md }}>
            <Icon name="lock" size={18} color={colors.goldText} />
            <Txt variant="small" color={colors.ink} style={{ flex: 1 }}>Documents are stored securely and used only to verify you.</Txt>
          </Card>
          {DOCS.map((d) => {
            const done = !!form[d.field];
            return (
              <Pressable key={d.field} onPress={() => pickImage(d.field)}
                style={({ hovered }: any) => [styles.upload, done && styles.uploadDone, !done && hovered && { borderColor: colors.borderStrong }]}>
                <IconTile icon={done ? 'check' : d.icon} tone={done ? 'success' : 'neutral'} />
                <View style={{ flex: 1 }}>
                  <Txt variant="bodyStrong">{d.label}</Txt>
                  <Txt variant="caption">{done ? 'Uploaded · tap to replace' : 'Tap to upload a photo'}</Txt>
                </View>
                <Icon name={done ? 'edit' : 'upload'} size={18} color={colors.muted} />
              </Pressable>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  progress: { flexDirection: 'row', gap: 6, marginBottom: space.xl },
  seg: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.border },
  form: { gap: space.lg },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  upload: {
    flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.sm, paddingRight: space.md,
    borderRadius: radius.md, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.borderStrong, backgroundColor: colors.surface,
  },
  uploadDone: { borderStyle: 'solid', borderColor: colors.success, backgroundColor: colors.successSoft },
});
