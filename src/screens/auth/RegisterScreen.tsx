import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  ScrollView, ActivityIndicator, Alert,
} from 'react-native';
import { COLORS, ID_TYPES } from '../../utils/constants';
import { registerUser, sendOTP } from '../../services/api';

export default function RegisterScreen({ navigation }: any) {
  const [form, setForm] = useState({ name: '', phone: '', email: '', idType: 'ghana_card', idNumber: '' });
  const [loading, setLoading] = useState(false);

  const update = (key: string, val: string) => setForm((f) => ({ ...f, [key]: val }));

  const handleRegister = async () => {
    if (!form.name || !form.phone || !form.idNumber) {
      Alert.alert('Missing Info', 'Please fill in all required fields.');
      return;
    }
    setLoading(true);
    try {
      await registerUser({ ...form, idImage: '' });
      await sendOTP(`+233${form.phone}`);
      navigation.navigate('OTP', { phone: `+233${form.phone}` });
    } catch {
      Alert.alert('Error', 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Create Account</Text>
      <Text style={styles.subtitle}>Join MABS — Ghana's fastest ride service</Text>

      <Text style={styles.label}>Full Name *</Text>
      <TextInput style={styles.input} placeholder="e.g. Kwame Mensah" value={form.name} onChangeText={(v) => update('name', v)} />

      <Text style={styles.label}>Phone Number *</Text>
      <View style={styles.phoneRow}>
        <View style={styles.prefix}><Text style={styles.prefixText}>🇬🇭 +233</Text></View>
        <TextInput style={styles.phoneInput} placeholder="XX XXX XXXX" keyboardType="phone-pad" maxLength={10} value={form.phone} onChangeText={(v) => update('phone', v)} />
      </View>

      <Text style={styles.label}>Email (optional)</Text>
      <TextInput style={styles.input} placeholder="you@email.com" keyboardType="email-address" autoCapitalize="none" value={form.email} onChangeText={(v) => update('email', v)} />

      <Text style={styles.label}>ID Type *</Text>
      <View style={styles.idTypeRow}>
        {ID_TYPES.map((id) => (
          <TouchableOpacity
            key={id.value}
            style={[styles.idTypeBtn, form.idType === id.value && styles.idTypeBtnActive]}
            onPress={() => update('idType', id.value)}>
            <Text style={[styles.idTypeBtnText, form.idType === id.value && styles.idTypeBtnTextActive]}>
              {id.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>ID Number *</Text>
      <TextInput
        style={styles.input}
        placeholder={form.idType === 'ghana_card' ? 'GHA-XXXXXXXXX-X' : 'Voter ID Number'}
        autoCapitalize="characters"
        value={form.idNumber}
        onChangeText={(v) => update('idNumber', v)}
      />

      <TouchableOpacity style={[styles.btn, loading && styles.btnDisabled]} onPress={handleRegister} disabled={loading}>
        {loading ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.btnText}>Create Account</Text>}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate('Login')}>
        <Text style={styles.link}>Already have an account? <Text style={styles.linkBold}>Sign in</Text></Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.white },
  content: { padding: 24, paddingTop: 60, paddingBottom: 40 },
  title: { fontSize: 28, fontWeight: '800', color: COLORS.text, marginBottom: 8 },
  subtitle: { fontSize: 14, color: COLORS.textLight, marginBottom: 28 },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 6, marginTop: 16 },
  input: {
    borderWidth: 1.5, borderColor: COLORS.lightGray, borderRadius: 12,
    paddingHorizontal: 14, height: 52, fontSize: 15, color: COLORS.text,
  },
  phoneRow: { flexDirection: 'row', borderWidth: 1.5, borderColor: COLORS.lightGray, borderRadius: 12, overflow: 'hidden' },
  prefix: { backgroundColor: COLORS.lightGray, paddingHorizontal: 14, justifyContent: 'center' },
  prefixText: { fontSize: 14, fontWeight: '600', color: COLORS.primary },
  phoneInput: { flex: 1, paddingHorizontal: 14, fontSize: 15, color: COLORS.text, height: 52 },
  idTypeRow: { flexDirection: 'row', gap: 12 },
  idTypeBtn: {
    flex: 1, paddingVertical: 12, borderRadius: 10,
    borderWidth: 1.5, borderColor: COLORS.lightGray, alignItems: 'center',
  },
  idTypeBtnActive: { borderColor: COLORS.primary, backgroundColor: '#FFF3CC' },
  idTypeBtnText: { fontSize: 14, color: COLORS.textLight, fontWeight: '600' },
  idTypeBtnTextActive: { color: COLORS.primary },
  btn: { backgroundColor: COLORS.primary, borderRadius: 12, paddingVertical: 16, alignItems: 'center', marginTop: 28, marginBottom: 16 },
  btnDisabled: { opacity: 0.5 },
  btnText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  link: { textAlign: 'center', color: COLORS.textLight, fontSize: 14 },
  linkBold: { color: COLORS.primary, fontWeight: '700' },
});
