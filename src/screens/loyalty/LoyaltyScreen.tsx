import React, { useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Alert,
} from 'react-native';
import { COLORS } from '../../utils/constants';
import { useLoyaltyStore, POINTS_TO_CEDI } from '../../store/loyaltyStore';

const TIER_COLORS = {
  Bronze: '#CD7F32',
  Silver: '#C0C0C0',
  Gold: '#D4A017',
  Platinum: '#E5E4E2',
};

const TIER_NEXT = { Bronze: 500, Silver: 2000, Gold: 5000, Platinum: 5000 };

const REWARDS = [
  { id: 'r1', title: 'GH₵5 Ride Discount', points: 100, icon: '🚗' },
  { id: 'r2', title: 'GH₵10 Ride Discount', points: 200, icon: '🎫' },
  { id: 'r3', title: 'Free Short Ride', points: 500, icon: '⚡' },
  { id: 'r4', title: 'GH₵50 Wallet Credit', points: 1000, icon: '💰' },
  { id: 'r5', title: 'Free Intercity Ride', points: 2000, icon: '🗺️' },
];

export default function LoyaltyScreen({ navigation }: any) {
  const { points, totalEarned, tier, redeemPoints, loadPoints } = useLoyaltyStore();

  useEffect(() => { loadPoints(); }, []);

  const nextTier = TIER_NEXT[tier];
  const progress = Math.min((points / nextTier) * 100, 100);

  const handleRedeem = (reward: typeof REWARDS[0]) => {
    if (points < reward.points) {
      Alert.alert('Not enough points', `You need ${reward.points - points} more points.`);
      return;
    }
    Alert.alert(
      'Redeem Reward',
      `Redeem ${reward.points} points for "${reward.title}"?`,
      [
        { text: 'Cancel' },
        {
          text: 'Redeem', onPress: () => {
            redeemPoints(reward.points);
            Alert.alert('🎉 Redeemed!', `${reward.title} has been added to your account.`);
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.back}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Loyalty Points</Text>
        <View style={{ width: 32 }} />
      </View>

      {/* Points card */}
      <View style={[styles.pointsCard, { backgroundColor: COLORS.secondary }]}>
        <View style={styles.tierBadge}>
          <Text style={[styles.tierText, { color: TIER_COLORS[tier] }]}>
            {tier === 'Bronze' ? '🥉' : tier === 'Silver' ? '🥈' : tier === 'Gold' ? '🥇' : '💎'} {tier}
          </Text>
        </View>
        <Text style={styles.pointsValue}>{points.toLocaleString()}</Text>
        <Text style={styles.pointsLabel}>MABS Points</Text>
        <Text style={styles.pointsEquiv}>≈ GH₵{(points / POINTS_TO_CEDI * 5).toFixed(2)} value</Text>

        {/* Progress to next tier */}
        {tier !== 'Platinum' && (
          <View style={styles.progressSection}>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${progress}%` }]} />
            </View>
            <Text style={styles.progressText}>
              {nextTier - points} points to {tier === 'Bronze' ? 'Silver' : tier === 'Silver' ? 'Gold' : 'Platinum'}
            </Text>
          </View>
        )}
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{totalEarned.toLocaleString()}</Text>
          <Text style={styles.statLabel}>Total Earned</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{points.toLocaleString()}</Text>
          <Text style={styles.statLabel}>Available</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>1pt</Text>
          <Text style={styles.statLabel}>Per GH₵1 spent</Text>
        </View>
      </View>

      {/* How to earn */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>How to Earn Points</Text>
        {[
          ['🚗', 'Complete a ride', '1 pt per GH₵1'],
          ['🗺️', 'Hire a vehicle', '1.5 pts per GH₵1'],
          ['🎁', 'Refer a friend', '50 pts per referral'],
          ['⭐', 'Rate your driver', '5 pts per rating'],
          ['📅', 'Schedule a ride', '10 bonus pts'],
        ].map(([icon, label, pts]) => (
          <View key={label} style={styles.earnRow}>
            <Text style={styles.earnIcon}>{icon}</Text>
            <Text style={styles.earnLabel}>{label}</Text>
            <Text style={styles.earnPts}>{pts}</Text>
          </View>
        ))}
      </View>

      {/* Rewards */}
      <Text style={styles.sectionTitle}>Redeem Rewards</Text>
      {REWARDS.map((reward) => (
        <TouchableOpacity
          key={reward.id}
          style={[styles.rewardCard, points < reward.points && styles.rewardCardDisabled]}
          onPress={() => handleRedeem(reward)}>
          <Text style={styles.rewardIcon}>{reward.icon}</Text>
          <View style={styles.rewardInfo}>
            <Text style={styles.rewardTitle}>{reward.title}</Text>
            <Text style={styles.rewardPoints}>{reward.points} points</Text>
          </View>
          <TouchableOpacity
            style={[styles.redeemBtn, points < reward.points && styles.redeemBtnDisabled]}
            onPress={() => handleRedeem(reward)}>
            <Text style={styles.redeemBtnText}>
              {points >= reward.points ? 'Redeem' : `Need ${reward.points - points} more`}
            </Text>
          </TouchableOpacity>
        </TouchableOpacity>
      ))}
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
  pointsCard: { margin: 16, borderRadius: 20, padding: 24, alignItems: 'center' },
  tierBadge: { backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 6, marginBottom: 16 },
  tierText: { fontSize: 14, fontWeight: '800' },
  pointsValue: { fontSize: 56, fontWeight: '900', color: COLORS.primary, lineHeight: 64 },
  pointsLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 14, marginTop: 4 },
  pointsEquiv: { color: COLORS.primary, fontSize: 13, fontWeight: '600', marginTop: 4 },
  progressSection: { width: '100%', marginTop: 20 },
  progressBar: { height: 6, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: COLORS.primary, borderRadius: 3 },
  progressText: { color: 'rgba(255,255,255,0.6)', fontSize: 11, marginTop: 6, textAlign: 'center' },
  statsRow: { flexDirection: 'row', gap: 10, marginHorizontal: 16, marginBottom: 16 },
  statCard: { flex: 1, backgroundColor: COLORS.white, borderRadius: 14, padding: 14, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, elevation: 2 },
  statValue: { fontSize: 18, fontWeight: '900', color: COLORS.primary, marginBottom: 4 },
  statLabel: { fontSize: 10, color: COLORS.textLight, textAlign: 'center' },
  card: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, marginHorizontal: 16, marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 12 },
  earnRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.lightGray },
  earnIcon: { fontSize: 20, marginRight: 12 },
  earnLabel: { flex: 1, fontSize: 14, color: COLORS.text },
  earnPts: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, paddingHorizontal: 16, marginBottom: 10 },
  rewardCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderRadius: 14, padding: 16, marginHorizontal: 16, marginBottom: 10, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, elevation: 2 },
  rewardCardDisabled: { opacity: 0.6 },
  rewardIcon: { fontSize: 28, marginRight: 12 },
  rewardInfo: { flex: 1 },
  rewardTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  rewardPoints: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
  redeemBtn: { backgroundColor: COLORS.primary, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  redeemBtnDisabled: { backgroundColor: COLORS.lightGray },
  redeemBtnText: { color: COLORS.white, fontSize: 12, fontWeight: '700' },
});
