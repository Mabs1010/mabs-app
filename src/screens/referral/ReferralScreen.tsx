import React, { useEffect, useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';
import { useAuthStore } from '../../store/authStore';
import { getReferrals } from '../../services/api';
import { isLiveSession } from '../../services/socket';
import { AppBar, Button, Card, colors, IconTile, radius, Row, Screen, SectionHeader, space, Stat, Txt } from '../../ui';

const STEPS = [
  { title: 'Share your code', text: 'Send it to friends by WhatsApp, SMS or anywhere.' },
  { title: 'They take a ride', text: 'Your friend signs up and completes their first trip.' },
  { title: 'You both get GH₵10', text: 'Credit lands in both wallets automatically.' },
];

export default function ReferralScreen({ navigation }: any) {
  const user = useAuthStore((s) => s.user);
  const [stats, setStats] = useState<{ code: string | null; joined: number; earned: number } | null>(null);
  useEffect(() => {
    if (!isLiveSession()) return;
    getReferrals().then((r) => setStats(r.data)).catch(() => {});
  }, []);
  const referralCode = stats?.code ?? user?.referralCode ?? `MABS${user?.id?.slice(0, 6).toUpperCase() ?? 'GHANA'}`;

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Join me on MABS. Sign up with my code ${referralCode} and we both get GH₵10 after your first ride: https://mabsgh.com/app`,
      });
    } catch { /* share sheet dismissed or unsupported */ }
  };

  return (
    <Screen width="narrow" header={<AppBar title="Refer a friend" onBack={() => navigation.goBack()} />}>
      <View style={styles.hero}>
        <IconTile icon="gift" tone="dark" size={72} />
        <Txt variant="h1" align="center" style={{ marginTop: space.lg }}>Give GH₵10, get GH₵10</Txt>
        <Txt variant="body" color={colors.inkSoft} align="center" style={{ marginTop: space.xs, maxWidth: 340 }}>
          When a friend takes their first MABS ride with your code, you both get wallet credit.
        </Txt>
      </View>

      <Card variant="tinted" style={{ alignItems: 'center' }}>
        <Txt variant="overline" color={colors.goldText}>Your code</Txt>
        <View style={styles.code}>
          <Txt variant="h1" style={{ letterSpacing: 4 }} selectable>{referralCode}</Txt>
        </View>
        <Button title="Share invite" icon="share" onPress={handleShare} />
      </Card>

      <Row gap={space.xs} align="stretch" style={{ marginTop: space.lg }}>
        <Stat label="Friends joined" value={String(stats?.joined ?? 0)} />
        <Stat label="Earned" value={`GH₵${stats?.earned ?? 0}`} />
      </Row>

      <SectionHeader title="How it works" />
      <Card style={{ gap: space.lg }}>
        {STEPS.map((s, i) => (
          <Row key={s.title} gap={space.md} align="flex-start">
            <View style={styles.num}><Txt variant="smallStrong" color={colors.espresso}>{i + 1}</Txt></View>
            <View style={{ flex: 1 }}>
              <Txt variant="bodyStrong">{s.title}</Txt>
              <Txt variant="small">{s.text}</Txt>
            </View>
          </Row>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', paddingVertical: space.xl },
  code: {
    width: '100%', alignItems: 'center', paddingVertical: space.lg, marginVertical: space.md, borderRadius: radius.md,
    borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.gold, backgroundColor: colors.surface,
  },
  num: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
});
