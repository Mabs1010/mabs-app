import React, { useState, useRef, useEffect } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import AuthLayout from '../../components/AuthLayout';
import { Alert, Button, colors, fonts, radius, space, Txt } from '../../ui';
import { verifyOTP, sendOTP, registerUser, driverVerifyOTP, driverSendOTP, registerDriver } from '../../services/api';
import { useAuthStore, fromApiUser } from '../../store/authStore';
import { DEMO_FALLBACKS, DEMO_MODE, DEV_DRIVER, DEV_TOKEN, DEV_USER } from '../../utils/devMode';

export default function OTPScreen({ route, navigation }: any) {
  // pendingRegistration is set when the user came from the Register screen:
  // the account is created only after the phone number is verified.
  // mode 'driver' uses the driver endpoints; pendingDriverRegistration comes from the driver application form.
  const { phone, pendingRegistration, pendingDriverRegistration } = route.params ?? { phone: '' };
  const isDriver = route.params?.mode === 'driver' || !!pendingDriverRegistration;
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(30);
  const inputs = useRef<(React.ComponentRef<typeof TextInput> | null)[]>([]);
  const setUser = useAuthStore((s) => s.setUser);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    const interval = setInterval(() => {
      if (!mounted.current) return;
      setResendTimer((t) => (t > 0 ? t - 1 : 0));
    }, 1000);
    return () => {
      mounted.current = false;
      clearInterval(interval);
    };
  }, []);

  const [focusIdx, setFocusIdx] = useState(0);

  const handleChange = (val: string, idx: number) => {
    if (!/^\d*$/.test(val)) return; // digits only
    if (val.length > 1) {
      // pasted or autofilled the whole code
      const digits = val.slice(0, 6 - idx).split('');
      const updated = [...otp];
      digits.forEach((d, k) => { updated[idx + k] = d; });
      setOtp(updated);
      inputs.current[Math.min(idx + digits.length, 5)]?.focus();
      return;
    }
    const updated = [...otp];
    updated[idx] = val;
    setOtp(updated);
    if (val && idx < 5) inputs.current[idx + 1]?.focus();
    if (!val && idx > 0) inputs.current[idx - 1]?.focus();
  };

  const handleVerify = async () => {
    const code = otp.join('');
    if (code.length < 6) {
      Alert.alert('Incomplete', 'Please enter all 6 digits.');
      return;
    }
    setLoading(true);
    try {
      if (isDriver) {
        const res = await driverVerifyOTP(phone, code);
        if (!mounted.current) return;
        if (res.data.token && res.data.driver) {
          await setUser(fromApiUser(res.data.driver, 'driver'), res.data.token);
          return;
        }
        if (res.data.newDriver) {
          const { registrationToken } = res.data;
          if (pendingDriverRegistration) {
            const reg = await registerDriver({ ...pendingDriverRegistration, phone, registrationToken });
            await setUser(fromApiUser(reg.data.driver, 'driver'), reg.data.token);
          } else {
            navigation.replace('DriverRegister', { phone, registrationToken });
          }
          return;
        }
        Alert.alert('Verification failed', 'Unexpected response from server. Please try again.');
        return;
      }

      const res = await verifyOTP(phone, code);
      if (!mounted.current) return;

      // Existing account → logged in. Setting the user flips the navigator to
      // the main app by itself (the old navigation.reset('MainTabs') targeted a
      // route the auth stack doesn't have).
      if (res.data.token && res.data.user) {
        await setUser(fromApiUser(res.data.user, 'rider'), res.data.token);
        return;
      }

      // New phone number → finish creating the account.
      if (res.data.newUser) {
        const { registrationToken } = res.data;
        if (pendingRegistration) {
          const reg = await registerUser({ ...pendingRegistration, phone, registrationToken });
          await setUser(fromApiUser(reg.data.user, 'rider'), reg.data.token);
        } else {
          navigation.replace('Register', { phone, registrationToken });
        }
        return;
      }
      Alert.alert('Verification failed', 'Unexpected response from server. Please try again.');
    } catch (err: any) {
      if (!mounted.current) return;
      if (!err?.response && DEMO_FALLBACKS) {
        // Demo/dev only: backend unreachable — log in with the sample account,
        // showing the details typed on the Create account screen, if any.
        const { name, email, idType, idNumber } = pendingRegistration ?? {};
        const typed = pendingRegistration ? { name, email, idType, idNumber } : {};
        await setUser({ ...(isDriver ? DEV_DRIVER : DEV_USER), ...typed, phone }, DEV_TOKEN);
        return;
      }
      // Previously ANY error (including a wrong code) logged the user in as a
      // mock account. Now a wrong/expired code is reported as such.
      Alert.alert('Verification failed', err?.response?.data?.error ?? 'Check your connection and try again.');
    } finally {
      if (mounted.current) setLoading(false);
    }
  };

  const handleResend = async () => {
    setResendTimer(30);
    setOtp(['', '', '', '', '', '']);
    inputs.current[0]?.focus();
    try {
      await (isDriver ? driverSendOTP(phone) : sendOTP(phone));
      Alert.alert('Code Resent', `A new code was sent to ${phone}`);
    } catch (err: any) {
      if (DEMO_MODE) {
        Alert.alert('Demo app', 'No code is sent in the demo. Enter any 6 digits.');
        return;
      }
      Alert.alert('Could not resend code', err?.response?.data?.error ?? 'Please try again shortly.');
    }
  };

  const handleKeyPress = (e: any, idx: number) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[idx] && idx > 0) {
      inputs.current[idx - 1]?.focus();
    }
  };

  const complete = otp.join('').length === 6;

  return (
    <AuthLayout
      title="Enter the code"
      step={pendingRegistration || pendingDriverRegistration ? 'Last step' : undefined}
      subtitle={DEMO_MODE ? 'This is the demo app, so no code is sent. Enter any 6 digits to continue.' : (
        <Txt variant="body" color={colors.inkSoft}>
          We sent a 6-digit code to <Txt variant="bodyStrong">{phone || 'your phone'}</Txt>
        </Txt>
      )}
      onBack={() => navigation.goBack()}
      footer={
        <View style={{ alignItems: 'center', gap: space.md }}>
          <Pressable onPress={handleResend} disabled={resendTimer > 0} hitSlop={8}>
            <Txt variant="smallStrong" color={resendTimer > 0 ? colors.muted : colors.goldText}>
              {resendTimer > 0 ? `Resend code in 0:${String(resendTimer).padStart(2, '0')}` : 'Resend code'}
            </Txt>
          </Pressable>
          <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
            <Txt variant="small">Wrong number? <Txt variant="smallStrong" color={colors.ink}>Change it</Txt></Txt>
          </Pressable>
        </View>
      }>
      <View style={styles.otpRow}>
        {otp.map((digit, i) => (
          <TextInput
            key={i}
            ref={(r) => { inputs.current[i] = r; }}
            style={[styles.otpBox, digit ? styles.otpBoxFilled : null, focusIdx === i && styles.otpBoxFocused]}
            maxLength={i === 0 ? 6 : 1}
            keyboardType="number-pad"
            textContentType={i === 0 ? 'oneTimeCode' : 'none'}
            autoComplete={i === 0 ? 'sms-otp' : 'off'}
            autoFocus={i === 0}
            value={digit}
            onFocus={() => setFocusIdx(i)}
            onChangeText={(v) => handleChange(v, i)}
            onKeyPress={(e) => handleKeyPress(e, i)}
            onSubmitEditing={handleVerify}
            selectTextOnFocus
            accessibilityLabel={`Digit ${i + 1}`}
          />
        ))}
      </View>
      <Button title="Verify and continue" onPress={handleVerify} loading={loading} disabled={!complete} />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  otpRow: { flexDirection: 'row', gap: space.xs, justifyContent: 'space-between' },
  otpBox: {
    flex: 1, minWidth: 0, maxWidth: 60, aspectRatio: 0.86, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border,
    backgroundColor: colors.surface, textAlign: 'center', fontSize: 24, fontFamily: fonts.bold, color: colors.ink,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
  },
  otpBoxFilled: { borderColor: colors.goldBorder, backgroundColor: colors.goldSoft },
  otpBoxFocused: { borderColor: colors.gold },
});
