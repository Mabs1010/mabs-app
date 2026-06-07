import React, { useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Switch, ScrollView, Alert,
} from 'react-native';
import { COLORS } from '../../utils/constants';
import { useSettingsStore } from '../../store/settingsStore';

const LANGUAGES = [
  { id: 'en', label: 'English' },
  { id: 'tw', label: 'Twi' },
  { id: 'pidgin', label: 'Pidgin' },
];

export default function SettingsScreen({ navigation }: any) {
  const {
    language, notifications, locationAlways, offlineMode,
    setLanguage, setNotifications, setLocationAlways, setOfflineMode, loadSettings,
  } = useSettingsStore();

  useEffect(() => { loadSettings(); }, []);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.back}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Settings</Text>
        <View style={{ width: 32 }} />
      </View>

      {/* Language */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Language / Kasa</Text>
        {LANGUAGES.map((l) => (
          <TouchableOpacity
            key={l.id}
            style={[styles.langRow, language === l.id && styles.langRowActive]}
            onPress={() => setLanguage(l.id)}>
            <Text style={[styles.langLabel, language === l.id && styles.langLabelActive]}>{l.label}</Text>
            {language === l.id && <Text style={styles.checkmark}>✓</Text>}
          </TouchableOpacity>
        ))}
      </View>

      {/* Notifications */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Notifications</Text>
        <View style={styles.toggleRow}>
          <View>
            <Text style={styles.toggleLabel}>Push Notifications</Text>
            <Text style={styles.toggleSub}>Ride updates, promos, alerts</Text>
          </View>
          <Switch
            value={notifications}
            onValueChange={setNotifications}
            trackColor={{ true: COLORS.primary }}
            thumbColor={COLORS.white}
          />
        </View>
      </View>

      {/* Location */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Location</Text>
        <View style={styles.toggleRow}>
          <View>
            <Text style={styles.toggleLabel}>Background Location</Text>
            <Text style={styles.toggleSub}>Track location even when app is closed</Text>
          </View>
          <Switch
            value={locationAlways}
            onValueChange={setLocationAlways}
            trackColor={{ true: COLORS.primary }}
            thumbColor={COLORS.white}
          />
        </View>
      </View>

      {/* Offline mode */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Connectivity</Text>
        <View style={styles.toggleRow}>
          <View>
            <Text style={styles.toggleLabel}>Offline Mode</Text>
            <Text style={styles.toggleSub}>Cache data for low-network areas</Text>
          </View>
          <Switch
            value={offlineMode}
            onValueChange={setOfflineMode}
            trackColor={{ true: COLORS.primary }}
            thumbColor={COLORS.white}
          />
        </View>
      </View>

      {/* Support */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Support</Text>
        {[
          { icon: '💬', label: 'Help & FAQ' },
          { icon: '📞', label: 'Contact Support' },
          { icon: '⭐', label: 'Rate MABS on Play Store' },
          { icon: '📄', label: 'Privacy Policy' },
          { icon: '📋', label: 'Terms of Service' },
        ].map((item) => (
          <TouchableOpacity key={item.label} style={styles.menuItem} onPress={() => Alert.alert(item.label, 'Coming soon')}>
            <Text style={styles.menuIcon}>{item.icon}</Text>
            <Text style={styles.menuLabel}>{item.label}</Text>
            <Text style={styles.menuArrow}>›</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.version}>MABS v1.0.0 · Made in Ghana 🇬🇭</Text>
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
  card: {
    backgroundColor: COLORS.white, borderRadius: 16, padding: 16,
    margin: 16, marginBottom: 0,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 12 },
  langRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 12, paddingHorizontal: 10, borderRadius: 10, marginBottom: 4,
  },
  langRowActive: { backgroundColor: '#FFF3CC' },
  langLabel: { fontSize: 15, color: COLORS.text },
  langLabelActive: { color: COLORS.primary, fontWeight: '700' },
  checkmark: { color: COLORS.primary, fontSize: 18, fontWeight: '700' },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  toggleLabel: { fontSize: 15, color: COLORS.text, fontWeight: '500' },
  toggleSub: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.lightGray },
  menuIcon: { fontSize: 18, marginRight: 12 },
  menuLabel: { flex: 1, fontSize: 14, color: COLORS.text },
  menuArrow: { fontSize: 18, color: COLORS.textLight },
  version: { textAlign: 'center', color: COLORS.textLight, fontSize: 12, marginTop: 24 },
});
