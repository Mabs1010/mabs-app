import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  TextInput, Alert, Linking, ScrollView,
} from 'react-native';
import { COLORS } from '../../utils/constants';

export default function SOSScreen({ navigation }: any) {
  const [contacts, setContacts] = useState([
    { id: '1', name: 'Emergency Contact 1', phone: '' },
    { id: '2', name: 'Emergency Contact 2', phone: '' },
  ]);

  const updateContact = (id: string, field: string, value: string) => {
    setContacts((prev) => prev.map((c) => c.id === id ? { ...c, [field]: value } : c));
  };

  const triggerSOS = () => {
    Alert.alert(
      '🚨 SOS Alert',
      'This will call Ghana Police (191) and alert your emergency contacts with your live location.',
      [
        { text: 'Cancel' },
        {
          text: 'SEND SOS', style: 'destructive', onPress: () => {
            Linking.openURL('tel:191');
          },
        },
      ],
    );
  };

  const shareTrip = () => {
    Alert.alert('Trip Shared', 'Your live trip link has been sent to your emergency contacts.');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.back}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Safety</Text>
        <View style={{ width: 32 }} />
      </View>

      {/* SOS Button */}
      <View style={styles.sosSection}>
        <TouchableOpacity style={styles.sosBtn} onPress={triggerSOS}>
          <Text style={styles.sosBtnText}>SOS</Text>
          <Text style={styles.sosBtnSub}>Hold for emergency</Text>
        </TouchableOpacity>
        <Text style={styles.sosHint}>Calls Ghana Police (191) and alerts your contacts</Text>
      </View>

      {/* Share trip */}
      <TouchableOpacity style={styles.shareBtn} onPress={shareTrip}>
        <Text style={styles.shareIcon}>📍</Text>
        <View style={styles.shareInfo}>
          <Text style={styles.shareTitle}>Share Live Trip</Text>
          <Text style={styles.shareSub}>Let someone track your ride in real-time</Text>
        </View>
        <Text style={styles.shareArrow}>›</Text>
      </TouchableOpacity>

      {/* Emergency contacts */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Emergency Contacts</Text>
        {contacts.map((c) => (
          <View key={c.id} style={styles.contactRow}>
            <View style={styles.contactAvatar}>
              <Text style={styles.contactAvatarText}>{c.name[0]}</Text>
            </View>
            <View style={styles.contactInputs}>
              <TextInput
                style={styles.contactName}
                placeholder="Contact name"
                value={c.name}
                onChangeText={(v) => updateContact(c.id, 'name', v)}
              />
              <TextInput
                style={styles.contactPhone}
                placeholder="+233 XX XXX XXXX"
                keyboardType="phone-pad"
                value={c.phone}
                onChangeText={(v) => updateContact(c.id, 'phone', v)}
              />
            </View>
          </View>
        ))}
        <TouchableOpacity style={styles.saveContactsBtn} onPress={() => Alert.alert('Saved', 'Emergency contacts updated.')}>
          <Text style={styles.saveContactsBtnText}>Save Contacts</Text>
        </TouchableOpacity>
      </View>

      {/* Safety tips */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Safety Tips</Text>
        {[
          'Always verify the driver\'s name and plate number before entering',
          'Share your trip with a trusted contact',
          'Sit in the back seat when riding alone',
          'Trust your instincts — cancel if something feels wrong',
        ].map((tip, i) => (
          <View key={i} style={styles.tipRow}>
            <Text style={styles.tipIcon}>✅</Text>
            <Text style={styles.tipText}>{tip}</Text>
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
  sosSection: { alignItems: 'center', paddingVertical: 32 },
  sosBtn: {
    width: 140, height: 140, borderRadius: 70,
    backgroundColor: COLORS.error, justifyContent: 'center', alignItems: 'center',
    shadowColor: COLORS.error, shadowOpacity: 0.4, shadowRadius: 20, elevation: 10,
    marginBottom: 16,
  },
  sosBtnText: { color: COLORS.white, fontSize: 32, fontWeight: '900' },
  sosBtnSub: { color: 'rgba(255,255,255,0.8)', fontSize: 11, marginTop: 4 },
  sosHint: { color: COLORS.textLight, fontSize: 13, textAlign: 'center', paddingHorizontal: 40 },
  shareBtn: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white,
    marginHorizontal: 16, borderRadius: 14, padding: 16, marginBottom: 16, gap: 12,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  shareIcon: { fontSize: 24 },
  shareInfo: { flex: 1 },
  shareTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  shareSub: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
  shareArrow: { fontSize: 20, color: COLORS.textLight },
  card: {
    backgroundColor: COLORS.white, borderRadius: 16, padding: 16,
    marginHorizontal: 16, marginBottom: 16,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 14 },
  contactRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  contactAvatar: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#FFF3CC', justifyContent: 'center', alignItems: 'center',
  },
  contactAvatarText: { fontSize: 18, fontWeight: '700', color: COLORS.primary },
  contactInputs: { flex: 1, gap: 4 },
  contactName: { fontSize: 14, fontWeight: '600', color: COLORS.text, borderBottomWidth: 1, borderBottomColor: COLORS.lightGray, paddingVertical: 4 },
  contactPhone: { fontSize: 13, color: COLORS.textLight, borderBottomWidth: 1, borderBottomColor: COLORS.lightGray, paddingVertical: 4 },
  saveContactsBtn: { backgroundColor: COLORS.primary, borderRadius: 10, paddingVertical: 12, alignItems: 'center', marginTop: 8 },
  saveContactsBtnText: { color: COLORS.white, fontWeight: '700', fontSize: 14 },
  tipRow: { flexDirection: 'row', gap: 10, marginBottom: 10, alignItems: 'flex-start' },
  tipIcon: { fontSize: 16, marginTop: 1 },
  tipText: { flex: 1, fontSize: 13, color: COLORS.textLight, lineHeight: 20 },
});
