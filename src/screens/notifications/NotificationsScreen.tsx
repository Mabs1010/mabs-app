import React, { useCallback, useState } from 'react';
import { Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { DEMO_FALLBACKS } from '../../utils/devMode';
import { getNotifications, markNotificationsRead } from '../../services/api';
import { isLiveSession } from '../../services/socket';
import { openFromNotification } from '../../navigation/navigationRef';
import { AppBar, Button, colors, EmptyState, FadeIn, IconName, IconTile, radius, Row, Screen, SkeletonRow, space, Tone, Txt } from '../../ui';

interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  data?: any;
}

const DEMO: Notification[] = [
  { id: 'n1', type: 'ride', title: 'Driver found', body: 'Kofi Asante is on the way to pick you up.', time: '2 min ago', read: false },
  { id: 'n2', type: 'promo', title: 'GH₵10 off today', body: 'Use code MABS10 on your next ride. Valid today only.', time: '1 hr ago', read: false },
  { id: 'n3', type: 'payment', title: 'Top-up received', body: 'GH₵50 from MTN MoMo was added to your wallet.', time: '3 hrs ago', read: true },
  { id: 'n4', type: 'ride', title: 'Trip complete', body: 'Your ride to Accra Mall is complete. Rate your driver.', time: 'Yesterday', read: true },
  { id: 'n5', type: 'system', title: 'ID verified', body: 'Your Ghana Card has been verified.', time: '2 days ago', read: true },
];

const TYPE: Record<string, { icon: IconName; tone: Tone }> = {
  ride: { icon: 'car', tone: 'gold' },
  ride_request: { icon: 'car', tone: 'gold' },
  promo: { icon: 'gift', tone: 'success' },
  payment: { icon: 'wallet', tone: 'info' },
  chat: { icon: 'chat', tone: 'neutral' },
  system: { icon: 'shield-check', tone: 'neutral' },
};

const timeAgo = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr${h > 1 ? 's' : ''} ago`;
  const d = Math.round(h / 24);
  return d === 1 ? 'Yesterday' : `${d} days ago`;
};

export default function NotificationsScreen({ navigation }: any) {
  const live = isLiveSession();
  const [items, setItems] = useState<Notification[]>(live ? [] : DEMO_FALLBACKS ? DEMO : []);
  const [refreshing, setRefreshing] = useState(false);
  const [loaded, setLoaded] = useState(!live);
  const unread = items.filter((n) => !n.read).length;

  const load = useCallback(async () => {
    if (!live) return;
    try {
      const res = await getNotifications();
      setItems((res.data?.notifications ?? []).map((n: any) => ({
        id: n.id, type: n.type, title: n.title, body: n.body, time: timeAgo(n.created_at), read: !!n.read_at, data: n.data,
      })));
    } catch { /* keep list */ } finally { setLoaded(true); }
  }, [live]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const open = (n: Notification) => {
    setItems((p) => p.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
    if (live && !n.read) markNotificationsRead(n.id).catch(() => {});
    if (n.data?.screen) openFromNotification(n.data);
  };
  const markAll = () => {
    setItems((p) => p.map((n) => ({ ...n, read: true })));
    if (live) markNotificationsRead().catch(() => {});
  };

  return (
    <Screen
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={colors.gold} />}
      header={
        <AppBar
          title="Notifications"
          subtitle={unread ? `${unread} unread` : 'You are all caught up'}
          onBack={() => navigation.goBack()}
          right={unread ? <Button title="Mark all read" variant="ghost" size="sm" full={false} onPress={markAll} /> : undefined}
        />
      }>
      {!loaded && items.length === 0 ? (
        <View>{[0, 1, 2, 3, 4].map((i) => <SkeletonRow key={i} />)}</View>
      ) : items.length === 0 ? (
        <EmptyState icon="bell" title="No notifications" message="Trip updates, payments and offers will show up here." />
      ) : (
        <View style={{ gap: space.xs }}>
          {items.map((n, i) => {
            const t = TYPE[n.type] ?? TYPE.system;
            return (
              <FadeIn key={n.id} index={Math.min(i, 8)}>
              <Pressable
                onPress={() => open(n)}
                style={({ hovered }: any) => [styles.item, !n.read && styles.unread, hovered && { borderColor: colors.borderStrong }]}>
                <IconTile icon={t.icon} tone={t.tone} size={42} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Row justify="space-between" gap={space.xs}>
                    <Txt variant="bodyStrong" style={{ flex: 1 }} numberOfLines={1}>{n.title}</Txt>
                    <Txt variant="caption">{n.time}</Txt>
                  </Row>
                  <Txt variant="small">{n.body}</Txt>
                </View>
                {!n.read ? <View style={styles.dot} /> : null}
              </Pressable>
              </FadeIn>
            );
          })}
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
