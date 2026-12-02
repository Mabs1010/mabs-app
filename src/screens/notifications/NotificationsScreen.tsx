import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { DEMO_FALLBACKS } from '../../utils/devMode';
import { AppBar, Button, colors, EmptyState, IconName, IconTile, radius, Row, Screen, space, Tone, Txt } from '../../ui';

interface Notification {
  id: string;
  type: 'ride' | 'promo' | 'payment' | 'system';
  title: string;
  body: string;
  time: string;
  read: boolean;
}

// TODO(upgrade): load from GET /notifications once push storage exists. Dev builds show samples.
const MOCK_NOTIFICATIONS: Notification[] = [
  { id: 'n1', type: 'ride', title: 'Driver found', body: 'Kofi Asante is on the way to pick you up.', time: '2 min ago', read: false },
  { id: 'n2', type: 'promo', title: 'GH₵10 off today', body: 'Use code MABS10 on your next ride. Valid today only.', time: '1 hr ago', read: false },
  { id: 'n3', type: 'payment', title: 'Top-up received', body: 'GH₵50 from MTN MoMo was added to your wallet.', time: '3 hrs ago', read: true },
  { id: 'n4', type: 'ride', title: 'Trip complete', body: 'Your ride to Accra Mall is complete. Rate your driver.', time: 'Yesterday', read: true },
  { id: 'n5', type: 'system', title: 'ID verified', body: 'Your Ghana Card has been verified.', time: '2 days ago', read: true },
  { id: 'n6', type: 'promo', title: 'Referral bonus', body: 'Your friend Ama joined MABS. GH₵10 was added to your wallet.', time: '3 days ago', read: true },
];

const TYPE: Record<Notification['type'], { icon: IconName; tone: Tone }> = {
  ride: { icon: 'car', tone: 'gold' },
  promo: { icon: 'gift', tone: 'success' },
  payment: { icon: 'wallet', tone: 'info' },
  system: { icon: 'shield-check', tone: 'neutral' },
};

export default function NotificationsScreen({ navigation }: any) {
  const [items, setItems] = useState(DEMO_FALLBACKS ? MOCK_NOTIFICATIONS : []);
  const unread = items.filter((n) => !n.read).length;

  const markRead = (id: string) => setItems((p) => p.map((n) => (n.id === id ? { ...n, read: true } : n)));
  const markAll = () => setItems((p) => p.map((n) => ({ ...n, read: true })));

  return (
    <Screen
      header={
        <AppBar
          title="Notifications"
          subtitle={unread ? `${unread} unread` : 'You are all caught up'}
          onBack={() => navigation.goBack()}
          right={unread ? <Button title="Mark all read" variant="ghost" size="sm" full={false} onPress={markAll} /> : undefined}
        />
      }>
      {items.length === 0 ? (
        <EmptyState icon="bell" title="No notifications" message="Trip updates, payments and offers will show up here." />
      ) : (
        <View style={{ gap: space.xs }}>
          {items.map((n) => (
            <Pressable
              key={n.id}
              onPress={() => markRead(n.id)}
              style={({ hovered }: any) => [styles.item, !n.read && styles.unread, hovered && { borderColor: colors.borderStrong }]}>
              <IconTile icon={TYPE[n.type].icon} tone={TYPE[n.type].tone} size={42} />
              <View style={{ flex: 1, gap: 2 }}>
                <Row justify="space-between" gap={space.xs}>
                  <Txt variant="bodyStrong" style={{ flex: 1 }} numberOfLines={1}>{n.title}</Txt>
                  <Txt variant="caption">{n.time}</Txt>
                </Row>
                <Txt variant="small">{n.body}</Txt>
              </View>
              {!n.read ? <View style={styles.dot} /> : null}
            </Pressable>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row', alignItems: 'flex-start', gap: space.sm, padding: space.md,
    borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
  },
  unread: { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.gold, marginTop: 6 },
});
