import React, { useState } from 'react';
import { Pressable, StatusBar, View } from 'react-native';
import { driverSendOTP, sendOTP } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { normalizeGhanaPhone } from '../../utils/phone';
import { DEMO_FALLBACKS, DEMO_MODE, DEV_DRIVER, DEV_TOKEN, DEV_USER } from '../../utils/devMode';
import AuthLayout from '../../components/AuthLayout';
import { Alert, Button, colors, GhanaFlag, Row, space, TextField, Txt } from '../../ui';

export default function LoginScreen({ navigation, route }: any) {
  const mode: 'rider' | 'driver' = route?.params?.mode === 'driver' ? 'driver' : 'rider';
  const isDriver = mode === 'driver';
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSendOTP = async () => {
    const e164 = normalizeGhanaPhone(phone);
    if (!e164) {
      setError('Enter a valid Ghana number, e.g. 024 123 4567');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await (isDriver ? driverSendOTP(e164) : sendOTP(e164));
      navigation.navigate('OTP', { phone: e164, mode });
    } catch (err: any) {
      if (DEMO_FALLBACKS) {
        // Dev only: backend not reachable, continue so the flow can be tested.
        navigation.navigate('OTP', { phone: e164, mode });
      } else {
        Alert.alert('Could not send code', err?.response?.data?.error ?? 'Check your connection and try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  // DEV: skip auth entirely (button is hidden in release builds)
  const handleDevSkip = () => useAuthStore.getState().setUser(isDriver ? DEV_DRIVER : DEV_USER, DEV_TOKEN);

  return (
    <AuthLayout
      title={isDriver ? 'Driver sign in' : 'Welcome back'}
      subtitle={isDriver ? 'Use the phone number on your driver account.' : "Enter your phone number and we'll text you a 6-digit code."}
      onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined}
      footer={
        <View style={{ gap: space.lg }}>
          <Pressable onPress={() => navigation.navigate(isDriver ? 'DriverRegister' : 'Register')} hitSlop={8}>
            <Txt variant="small" align="center">
              {isDriver ? 'Not a MABS driver yet? ' : 'New to MABS? '}
              <Txt variant="smallStrong" color={colors.goldText}>{isDriver ? 'Apply to drive' : 'Create an account'}</Txt>
            </Txt>
          </Pressable>
          <Pressable onPress={() => navigation.setParams({ mode: isDriver ? 'rider' : 'driver' })} hitSlop={8}>
            <Txt variant="small" align="center">
              {isDriver ? 'Looking for a ride? ' : 'Drive with MABS? '}
              <Txt variant="smallStrong" color={colors.goldText}>{isDriver ? 'Rider sign in' : 'Driver sign in'}</Txt>
            </Txt>
          </Pressable>
          {DEMO_FALLBACKS ? (
            <Button title={DEMO_MODE ? 'Explore without signing in' : 'Dev: skip login'} variant="secondary" size="sm" icon="zap" onPress={handleDevSkip} />
          ) : null}
        </View>
      }>
      <StatusBar barStyle="dark-content" />
      <TextField
        label="Phone number"
        placeholder="24 123 4567"
        keyboardType="phone-pad"
        maxLength={13}
        value={phone}
        onChangeText={(v) => { setPhone(v); if (error) setError(''); }}
        onSubmitEditing={handleSendOTP}
        error={error}
        autoFocus
        prefix={
          <Row gap={6}>
            <GhanaFlag width={20} />
            <Txt variant="bodyStrong">+233</Txt>
          </Row>
        }
      />
      <Button title="Send code" onPress={handleSendOTP} loading={loading} disabled={!phone} />
    </AuthLayout>
  );
}
