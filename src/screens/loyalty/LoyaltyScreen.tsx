import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLoyaltyStore, POINTS_TO_CEDI } from '../../store/loyaltyStore';
import {
  Alert, AppBar, Button, Card, colors, Icon, IconName, IconTile, ListGroup, ListItem, radius, Row, Screen,
  SectionHeader, space, Txt, useResponsive,
} from '../../ui';

type Tier = 'Bronze' | 'Silver' | 'Gold' | 'Platinum';

const TIERS: Record<Tier, { icon: IconName; color: string; next?: Tier; at: number }> = {
  Bronze: { icon: 'medal', color: '#C98A4B', next: 'Silver', at: 500 },
  Silver: { icon: 'medal', color: '#B9BEC7', next: 'Gold', at: 2000 },
  Gold: { icon: 'trophy', color: colors.gold, next: 'Platinum', at: 5000 },
  Platinum: { icon: 'gem', color: '#D9E4EC', at: 5000 },
};

const REWARDS: { id: string; title: string; points: number; icon: IconName }[] = [
  { id: 'r1', title: 'GH₵5 off a ride', points: 100, icon: 'ticket' },
  { id: 'r2', title: 'GH₵10 off a ride', points: 200, icon: 'ticket' },
  { id: 'r3', title: 'Free short ride', points: 500, icon: 'car' },
  { id: 'r4', title: 'GH₵50 wallet credit', points: 1000, icon: 'wallet' },
  { id: 'r5', title: 'Free intercity ride', points: 2000, icon: 'route' },
];

const EARN: { icon: IconName; label: string; pts: string }[] = [
  { icon: 'car', label: 'Complete a ride', pts: '1 pt per GH₵1' },
  { icon: 'route', label: 'Hire a vehicle', pts: '1.5 pts per GH₵1' },
  { icon: 'gift', label: 'Refer a friend', pts: '50 pts' },
  { icon: 'star', label: 'Rate your driver', pts: '5 pts' },
];

export default function LoyaltyScreen({ navigation }: any) {
  const { isTablet } = useResponsive();
  const { points, totalEarned, tier, redeemPoints, loadPoints } = useLoyaltyStore();
  useEffect(() => { loadPoints(); }, []);

  const t = TIERS[tier as Tier];
  const progress = t.next ? Math.min(points / t.at, 1) : 1;

  const handleRedeem = (reward: typeof REWARDS[number]) => {
    if (points < reward.points) {
      Alert.alert('Not enough points yet', `You need ${reward.points - points} more points for this reward.`);
      return;
    }
    Alert.alert('Redeem reward?', `Use ${reward.points} points for "${reward.title}".`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Redeem', onPress: () => { redeemPoints(reward.points); Alert.alert('Reward redeemed', `${reward.title} has been added to your account.`); } },
    ]);
  };

  const hero = (
    <View style={styles.hero}>
      <View style={styles.glow} />
      <Row justify="space-between">
        <Row gap={space.xs} style={styles.tierPill}>
          <Icon name={t.icon} size={14} color={t.color} />
          <Txt variant="smallStrong" color={colors.onDark}>{tier} member</Txt>
        </Row>
        <Txt variant="caption" color={colors.onDarkMuted}>≈ GH₵{((points / POINTS_TO_CEDI) * 5).toFixed(2)}</Txt>
      </Row>
      <Txt variant="display" color={colors.onDark} style={{ marginTop: space.lg, fontSize: 44, lineHeight: 50 }}>{points.toLocaleString()}</Txt>
      <Txt variant="small" color={colors.onDarkSoft}>points available · {totalEarned.toLocaleString()} earned all time</Txt>
      {t.next ? (
        <View style={{ marginTop: space.lg }}>
          <View style={styles.track}><View style={[styles.fill, { width: `${progress * 100}%` }]} /></View>
          <Txt variant="caption" color={colors.onDarkSoft} style={{ marginTop: space.xs }}>
            {Math.max(0, t.at - points).toLocaleString()} points to {t.next}
          </Txt>
        </View>
      ) : null}
    </View>
  );

  const rewards = (
    <>
      <SectionHeader title="Rewards" />
      <View style={{ gap: space.xs }}>
        {REWARDS.map((r) => {
          const can = points >= r.points;
          return (
            <Card key={r.id} padded={false} style={styles.reward}>
              <IconTile icon={r.icon} tone={can ? 'gold' : 'neutral'} />
              <View style={{ flex: 1 }}>
                <Txt variant="bodyStrong">{r.title}</Txt>
                <Txt variant="caption">{r.points.toLocaleString()} points</Txt>
              </View>
              <Button title={can ? 'Redeem' : `${r.points - points} to go`} size="sm" full={false}
                variant={can ? 'dark' : 'secondary'} disabled={!can} onPress={() => handleRedeem(r)} />
            </Card>
          );
        })}
      </View>
    </>
  );

  const earn = (
    <>
      <SectionHeader title="Ways to earn" />
      <ListGroup>
        {EARN.map((e) => (
          <ListItem key={e.label} icon={e.icon} title={e.label} right={<Txt variant="smallStrong" color={colors.goldText}>{e.pts}</Txt>} />
        ))}
      </ListGroup>
    </>
  );

  return (
    <Screen width={isTablet ? 'wide' : 'content'} header={<AppBar title="Rewards" onBack={() => navigation.goBack()} />}>
      {isTablet ? (
        <Row align="flex-start" gap={space.xl}>
          <View style={{ width: 400 }}>{hero}{earn}</View>
          <View style={{ flex: 1 }}>{rewards}</View>
        </Row>
      ) : (
        <>{hero}{rewards}{earn}</>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.espresso, borderRadius: radius.xl, padding: space.xl, overflow: 'hidden' },
  glow: { position: 'absolute', width: 280, height: 280, borderRadius: 140, right: -100, top: -140, backgroundColor: 'rgba(212,160,23,0.16)' },
  tierPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.08)' },
  track: { height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4, backgroundColor: colors.gold },
  reward: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.sm, paddingRight: space.md },
});
