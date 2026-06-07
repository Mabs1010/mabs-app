import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  TextInput, StatusBar, ActivityIndicator, Alert,
} from 'react-native';
import { COLORS } from '../../utils/constants';
import { sendOTP } from '../../services/api';

export default function LoginScreen({ navigation }: any) {
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSendOTP = async () => {
    const cleaned = phone.replace(/\s/g, '');
    if (cleaned.length < 9) {
      Alert.alert('Invalid Number', 'Enter a valid Ghana phone number');
      return;
    }
    setLoading(true);
    try {
      await sendOTP(`+233${cleaned}`);
      navigation.navigate('OTP', { phone: `+233${cleaned}` });
    } catch {
      // If backend not connected, go to OTP anyway for testing
      navigation.navigate('OTP', { phone: `+233${cleaned}` });
    } finally {
      setLoading(false);
    }
  };

  // DEV: skip auth entirely
  const handleDevSkip = () => {
    const { setUser } = require('../../store/authStore').useAuthStore.getState();
    setUser({
      id: 'dev-001', name: 'Kwame Mensah', phone: '+233201234567',
      idType: 'ghana_card', idNumber: 'GHA-123456789-0',
      idVerified: true, rating: 4.9,
    }, 'dev-token');
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />
      <Text style={styles.title}>Enter your number</Text>
      <Text style={styles.subtitle}>We'll send a verification code to your phone</Text>

      <View style={styles.phoneRow}>
        <View style={styles.prefix}>
          <Text style={styles.prefixText}>🇬🇭 +233</Text>
        </View>
        <TextInput
          style={styles.input}
          placeholder="XX XXX XXXX"
          keyboardType="phone-pad"
          maxLength={10}
          value={phone}
          onChangeText={setPhone}
        />
      </View>

      <TouchableOpacity
        style={[styles.btn, (!phone || loading) && styles.btnDisabled]}
        onPress={handleSendOTP}
        disabled={!phone || loading}>
        {loading ? (
          <ActivityIndicator color={COLORS.white} />
        ) : (
          <Text style={styles.btnText}>Continue</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate('Register')}>
        <Text style={styles.link}>New to MABS? <Text style={styles.linkBold}>Create account</Text></Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.devBtn} onPress={handleDevSkip}>
        <Text style={styles.devBtnText}>⚡ Dev: Skip Login</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.white, padding: 24, paddingTop: 60, },
  title: { fontSize: 28, fontWeight: '800', color: COLORS.text, marginBottom: 8 },
  subtitle: { fontSize: 14, color: COLORS.textLight, marginBottom: 32 },
  phoneRow: { flexDirection: 'row', marginBottom: 24, borderWidth: 1.5, borderColor: COLORS.lightGray, borderRadius: 12, overflow: 'hidden' },
  prefix: { backgroundColor: COLORS.lightGray, paddingHorizontal: 14, justifyContent: 'center' },
  prefixText: { fontSize: 15, fontWeight: '600', color: COLORS.primary },
  input: { flex: 1, paddingHorizontal: 14, fontSize: 16, color: COLORS.text, height: 54 },
  btn: { backgroundColor: COLORS.primary, borderRadius: 12, paddingVertical: 16, alignItems: 'center', marginBottom: 20 },
  btnDisabled: { opacity: 0.5 },
  btnText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  link: { textAlign: 'center', color: COLORS.textLight, fontSize: 14 },
  linkBold: { color: COLORS.primary, fontWeight: '700' },
  devBtn: {
    marginTop: 24, borderWidth: 1, borderColor: COLORS.lightGray,
    borderRadius: 10, paddingVertical: 10, alignItems: 'center',
  },
  devBtnText: { color: COLORS.textLight, fontSize: 13 },
});
