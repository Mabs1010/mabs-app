import React, { useState } from 'react';
import { Pressable } from 'react-native';
import { ID_TYPES } from '../../utils/constants';
import AuthLayout from '../../components/AuthLayout';
import { Alert, Button, colors, GhanaFlag, Row, Segmented, TextField, Txt } from '../../ui';
import { registerUser, sendOTP } from '../../services/api';
import { useAuthStore, fromApiUser } from '../../store/authStore';
import { normalizeGhanaPhone } from '../../utils/phone';
import { DEMO_FALLBACKS } from '../../utils/devMode';

/**
 * Two ways in:
 *  1. From Welcome/Login "Create account": collect details → send OTP → the
 *     OTP screen verifies the phone and then creates the account.
 *  2. From the OTP screen for an unknown number: the phone is already
 *     verified (route.params.registrationToken) → create the account directly.
 * Previously the account was created BEFORE the phone was verified, so anyone
 * could register (and get a login token for) someone else's number.
 */
export default function RegisterScreen({ navigation, route }: any) {
  const verifiedPhone: string | undefined = route?.params?.phone;
  const registrationToken: string | undefined = route?.params?.registrationToken;
  const [form, setForm] = useState({
    name: '',
    phone: verifiedPhone ? verifiedPhone.replace(/^\+233/, '') : '',
    email: '', idType: 'ghana_card', idNumber: '', referralCode: '',
  });
  const [loading, setLoading] = useState(false);
  const setUser = useAuthStore((s) => s.setUser);

  const update = (key: string, val: string) => setForm((f) => ({ ...f, [key]: val }));

  const handleRegister = async () => {
    if (!form.name.trim() || !form.phone || !form.idNumber.trim()) {
      Alert.alert('Missing Info', 'Please fill in all required fields.');
      return;
    }
    const phone = normalizeGhanaPhone(form.phone);
    if (!phone) {
      Alert.alert('Invalid Number', 'Enter a valid Ghana phone number, e.g. 024 123 4567');
      return;
    }
    const details = {
      name: form.name.trim(),
      email: form.email.trim() || undefined,
      idType: form.idType,
      idNumber: form.idNumber.trim().toUpperCase(),
      referralCode: form.referralCode.trim().toUpperCase() || undefined,
    };
    setLoading(true);
    try {
      if (registrationToken && verifiedPhone) {
        const res = await registerUser({ ...details, phone: verifiedPhone, registrationToken });
        await setUser(fromApiUser(res.data.user), res.data.token);
      } else {
        await sendOTP(phone);
        navigation.navigate('OTP', { phone, pendingRegistration: details });
      }
    } catch (err: any) {
      if (!err?.response && DEMO_FALLBACKS && !registrationToken) {
        // Demo/dev only: no server to text a code, so carry on to the code
        // screen, which accepts any 6 digits (same as signing in).
        navigation.navigate('OTP', { phone, pendingRegistration: details });
        return;
      }
      Alert.alert('Registration failed', err?.response?.data?.error ?? 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      step={verifiedPhone ? 'Last step' : 'Step 1 of 2'}
      subtitle="It takes a minute. We verify every rider to keep drivers safe too."
      onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined}
      footer={
        <Pressable onPress={() => navigation.navigate('Login', undefined, { pop: true })} hitSlop={8}>
          <Txt variant="small" align="center">
            Already have an account? <Txt variant="smallStrong" color={colors.goldText}>Sign in</Txt>
          </Txt>
        </Pressable>
      }>
      <TextField label="Full name" placeholder="e.g. Kwame Mensah" value={form.name}
        onChangeText={(v) => update('name', v)} autoComplete="name" textContentType="name" />
      <TextField
        label="Phone number"
        placeholder="24 123 4567"
        keyboardType="phone-pad"
        maxLength={13}
        value={form.phone}
        onChangeText={(v) => update('phone', v)}
        editable={!verifiedPhone}
        hint={verifiedPhone ? 'Verified' : "We'll text a code to confirm it's yours"}
        prefix={<Row gap={6}><GhanaFlag width={20} /><Txt variant="bodyStrong">+233</Txt></Row>}
      />
      <TextField label="Email (optional)" placeholder="you@email.com" keyboardType="email-address"
        autoCapitalize="none" value={form.email} onChangeText={(v) => update('email', v)} />
      <Txt variant="smallStrong" color={colors.inkSoft} style={{ marginBottom: -10 }}>ID type</Txt>
      <Segmented
        options={ID_TYPES.map((id) => ({ value: id.value, label: id.label }))}
        value={form.idType}
        onChange={(v) => update('idType', v)}
      />
      <TextField
        label="ID number"
        placeholder={form.idType === 'ghana_card' ? 'GHA-XXXXXXXXX-X' : 'Voter ID number'}
        autoCapitalize="characters"
        value={form.idNumber}
        onChangeText={(v) => update('idNumber', v)}
      />
      <TextField
        label="Referral code (optional)"
        placeholder="e.g. MABSKOF1234"
        autoCapitalize="characters"
        value={form.referralCode}
        onChangeText={(v) => update('referralCode', v)}
        hint="Got a code from a friend? You both get GH₵10 after your first ride."
      />
      <Button title={verifiedPhone ? 'Create account' : 'Continue'} iconRight="forward" onPress={handleRegister} loading={loading} />
    </AuthLayout>
  );
}
