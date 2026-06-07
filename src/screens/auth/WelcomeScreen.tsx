import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StatusBar } from 'react-native';
import { COLORS } from '../../utils/constants';

export default function WelcomeScreen({ navigation }: any) {
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.secondary} />
      <View style={styles.hero}>
        <Text style={styles.logo}>MABS</Text>
        <Text style={styles.tagline}>Ghana's Fastest Growing Ride Service 🇬🇭</Text>
        <View style={styles.badges}>
          <View style={styles.badge}><Text style={styles.badgeText}>🚗 Saloon</Text></View>
          <View style={styles.badge}><Text style={styles.badgeText}>🚙 SUV</Text></View>
          <View style={styles.badge}><Text style={styles.badgeText}>🛻 Pickup</Text></View>
          <View style={styles.badge}><Text style={styles.badgeText}>🚐 Minivan</Text></View>
        </View>
      </View>
      <View style={styles.bottom}>
        <TouchableOpacity style={styles.btnPrimary} onPress={() => navigation.navigate('Login')}>
          <Text style={styles.btnPrimaryText}>🚀 Get Started as Rider</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.btnSecondary} onPress={() => navigation.navigate('Login')}>
          <Text style={styles.btnSecondaryText}>I already have an account</Text>
        </TouchableOpacity>
        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>or</Text>
          <View style={styles.dividerLine} />
        </View>
        <TouchableOpacity style={styles.btnDriver} onPress={() => navigation.navigate('DriverRegister')}>
          <Text style={styles.btnDriverText}>🚗 Register as a Driver</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.secondary },
  hero: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 },
  logo: { fontSize: 72, fontWeight: '900', color: COLORS.primary, letterSpacing: 4, marginBottom: 12 },
  tagline: { fontSize: 16, color: 'rgba(255,255,255,0.8)', textAlign: 'center', lineHeight: 24, marginBottom: 28 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  badge: { backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  badgeText: { color: COLORS.white, fontSize: 13, fontWeight: '600' },
  bottom: { padding: 24, paddingBottom: 48 },
  btnPrimary: { backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginBottom: 12 },
  btnPrimaryText: { color: COLORS.white, fontSize: 16, fontWeight: '800' },
  btnSecondary: { borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.4)', borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginBottom: 20 },
  btnSecondaryText: { color: 'rgba(255,255,255,0.8)', fontSize: 15 },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 },
  dividerLine: { flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.2)' },
  dividerText: { color: 'rgba(255,255,255,0.5)', fontSize: 13 },
  btnDriver: { borderWidth: 1.5, borderColor: COLORS.primary, borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  btnDriverText: { color: COLORS.primary, fontSize: 15, fontWeight: '700' },
});
