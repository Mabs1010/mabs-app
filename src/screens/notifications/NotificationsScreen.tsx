import React, { useState } from 'react';
import {
  View, Text, StyleSheet, FlatList,
  TouchableOpacity,
} from 'react-native';
import { COLORS } from '../../utils/constants';

interface Notification {
  id: string;
  type: 'ride' | 'promo' | 'payment' | 'system';
  title: string;
  body: string;
  time: string;
  read: boolean;
}

const MOCK_NOTIFICATIONS: Notification[] = [
  { id: 'n1', type: 'ride', title: '🚗 Driver Found!', body: 'Kofi Asante is on his way to pick you up.', time: '2 min ago', read: false },
  { id: 'n2', type: 'promo', title: '🎁 Special Offer!', body: 'Use code MABS10 for GH₵10 off your next ride. Valid today only!', time: '1 hr ago', read: false },
  { id: 'n3', type: 'payment', title: '💳 Payment Received', body: 'GH₵50 top-up via MTN MoMo was successful.', time: '3 hrs ago', read: true },
  { id: 'n4', type: 'ride', title: '✅ Ride Complete', body: 'Your ride to Accra Mall is complete. Rate your driver!', time: 'Yesterday', read: true },
  { id: 'n5', type: 'system', title: '🛡️ ID Verified', body: 'Your Ghana Card has been verified successfully.', time: '2 days ago', read: true },
  { id: 'n6', type: 'promo', title: '🎉 Referral Bonus!', body: 'Your friend Ama joined MABS. GH₵10 added to your wallet!', time: '3 days ago', read: true },
  { id: 'n7', type: 'ride', title: '📅 Ride Reminder', body: 'Your scheduled ride to Kumasi is tomorrow at 8:00 AM.', time: '3 days ago', read: true },
];

const TYPE_ICONS: Record<string, string> = {
  ride: '🚗', promo: '🎁', payment: '💳', system: '🛡️',
};

const TYPE_COLORS: Record<string, string> = {
  ride: '#FFF3CC', promo: '#E8F5E9', payment: '#E3F2FD', system: '#FFF3CC',
};

export default function NotificationsScreen({ navigation }: any) {
  const [notifications, setNotifications] = useState(MOCK_NOTIFICATIONS);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const markRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, read: true } : n));
  };

  const renderItem = ({ item }: { item: Notification }) => (
    <TouchableOpacity
      style={[styles.item, !item.read && styles.itemUnread]}
      onPress={() => markRead(item.id)}>
      <View style={[styles.iconBox, { backgroundColor: TYPE_COLORS[item.type] }]}>
        <Text style={styles.iconText}>{TYPE_ICONS[item.type]}</Text>
      </View>
      <View style={styles.content}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{item.title}</Text>
          {!item.read && <View style={styles.unreadDot} />}
        </View>
        <Text style={styles.body}>{item.body}</Text>
        <Text style={styles.time}>{item.time}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.back}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
        </Text>
        {unreadCount > 0 ? (
          <TouchableOpacity onPress={markAllRead}>
            <Text style={styles.markAll}>Mark all read</Text>
          </TouchableOpacity>
        ) : <View style={{ width: 80 }} />}
      </View>

      <FlatList
        data={notifications}
        keyExtractor={(i) => i.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>🔔</Text>
            <Text style={styles.emptyText}>No notifications yet</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: COLORS.white, paddingHorizontal: 20, paddingTop: 52, paddingBottom: 16,
    borderBottomWidth: 1, borderBottomColor: COLORS.lightGray,
  },
  back: { fontSize: 24, color: COLORS.primary, fontWeight: '700' },
  headerTitle: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  markAll: { fontSize: 13, color: COLORS.primary, fontWeight: '600' },
  list: { padding: 16 },
  item: {
    flexDirection: 'row', backgroundColor: COLORS.white, borderRadius: 14,
    padding: 14, marginBottom: 10, gap: 12,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1,
  },
  itemUnread: { borderLeftWidth: 3, borderLeftColor: COLORS.primary },
  iconBox: {
    width: 44, height: 44, borderRadius: 22,
    justifyContent: 'center', alignItems: 'center',
  },
  iconText: { fontSize: 20 },
  content: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  title: { fontSize: 14, fontWeight: '700', color: COLORS.text, flex: 1 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.primary },
  body: { fontSize: 13, color: COLORS.textLight, lineHeight: 18, marginBottom: 6 },
  time: { fontSize: 11, color: COLORS.gray },
  empty: { alignItems: 'center', paddingTop: 80 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 15, color: COLORS.textLight },
});
