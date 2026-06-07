import React from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Share, ScrollView,
} from 'react-native';
import { COLORS } from '../../utils/constants';
import { useAuthStore } from '../../store/authStore';

export default function ReferralScreen({ navigation }: any) {
  const user = useAuthStore((s) => s.user);
  const referralCode = `MABS${user?.id?.slice(0, 6).toUpperCase() ?? 'GHANA'}`;

  const handleShare = async () => {
    await Share.share({
      message: `🚗 Join me on MABS — Ghana's fastest ride app! Use my code ${referralCode} and get GH₵10 off your first ride. Download: https://mabsgh.com/app`,
    });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.back}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Refer & Earn</Text>
        <View style={{ width: 32 }} />
      </View>

      <View style={styles.hero}>
        <Text style={styles.heroIcon}>🎁</Text>
        <Text style={styles.heroTitle}>Earn GH₵10 per referral</Text>
        <Text style={styles.heroSub}>
          Share your code with friends. When they complete their first ride, you both get GH₵10 credit.
        </Text>
      </View>

      <View style={styles.codeCard}>
        <Text style={styles.codeLabel}>Your Referral Code</Text>
        <Text style={styles.code}>{referralCode}</Text>
        <TouchableOpacity style={styles.copyBtn} onPress={handleShare}>
          <Text style={styles.copyBtnText}>Share Code</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>0</Text>
          <Text style={styles.statLabel}>Friends Invited</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>GH₵0</Text>
          <Text style={styles.statLabel}>Total Earned</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>GH₵0</Text>
          <Text style={styles.statLabel}>Pending</Text>
        </View>
      </View>

      <View style={styles.stepsCard}>
        <Text style={styles.stepsTitle}>How it works</Text>
        {[
          { step: '1', text: 'Share your code with a friend' },
          { step: '2', text: 'They sign up and complete their first ride' },
          { step: '3', text: 'You both get GH₵10 wallet credit' },
        ].map((s) => (
          <View key={s.step} style={styles.stepRow}>
            <View style={styles.stepNum}><Text style={styles.stepNumText}>{s.step}</Text></View>
            <Text style={styles.stepText}>{s.text}</Text>
          </View>
        ))}
      </View>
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
  hero: { alignItems: 'center', padding: 32 },
  heroIcon: { fontSize: 64, marginBottom: 16 },
  heroTitle: { fontSize: 24, fontWeight: '800', color: COLORS.text, marginBottom: 10, textAlign: 'center' },
  heroSub: { fontSize: 14, color: COLORS.textLight, textAlign: 'center', lineHeight: 22 },
  codeCard: {
    backgroundColor: COLORS.primary, borderRadius: 20, padding: 24,
    marginHorizontal: 16, alignItems: 'center', marginBottom: 16,
  },
  codeLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginBottom: 8 },
  code: { color: COLORS.white, fontSize: 32, fontWeight: '900', letterSpacing: 4, marginBottom: 20 },
  copyBtn: { backgroundColor: COLORS.white, borderRadius: 12, paddingHorizontal: 32, paddingVertical: 12 },
  copyBtnText: { color: COLORS.primary, fontWeight: '800', fontSize: 15 },
  statsRow: { flexDirection: 'row', gap: 10, marginHorizontal: 16, marginBottom: 16 },
  statCard: {
    flex: 1, backgroundColor: COLORS.white, borderRadius: 14, padding: 14, alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  statValue: { fontSize: 20, fontWeight: '800', color: COLORS.primary, marginBottom: 4 },
  statLabel: { fontSize: 11, color: COLORS.textLight, textAlign: 'center' },
  stepsCard: {
    backgroundColor: COLORS.white, borderRadius: 16, padding: 20,
    marginHorizontal: 16,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  stepsTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 16 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 14 },
  stepNum: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: '#FFF3CC', justifyContent: 'center', alignItems: 'center',
  },
  stepNumText: { fontSize: 14, fontWeight: '800', color: COLORS.primary },
  stepText: { flex: 1, fontSize: 14, color: COLORS.text, lineHeight: 20 },
});
