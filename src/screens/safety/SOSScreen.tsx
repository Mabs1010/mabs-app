import React, { useEffect, useRef, useState } from 'react';
import { Animated, Linking, Pressable, Share, StyleSheet, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRideStore } from '../../store/rideStore';
import { getEmergencyContacts, markSosSafe, saveEmergencyContacts, sendSos } from '../../services/api';
import { getCurrentLocation } from '../../services/locationService';
import { isLiveSession } from '../../services/socket';
import {
  Alert, AppBar, Button, Card, colors, Icon, ListGroup, ListItem, Row, Screen, SectionHeader, shadow, space, TextField, Txt,
} from '../../ui';

const CONTACTS_KEY = 'sos_contacts';
const OPEN_ALERT_KEY = 'sos_open_alert';
const SLOTS = 3;
const ACTIVE = ['driver_found', 'driver_arriving', 'in_ride'];

const HOTLINES = [
  { label: 'Police', number: '191' },
  { label: 'Ambulance', number: '193' },
  { label: 'Fire', number: '192' },
];

const TIPS = [
  "Check the driver's name, photo and plate before you get in",
  'Share your trip with someone you trust',
  'Sit in the back seat when riding alone',
  'Trust your instincts. Cancel if something feels wrong',
];

type Contact = { id: string; name: string; phone: string };
type OpenAlert = { id: string; contactsNotified: number; contactsTotal: number; smsLimited?: boolean; at: number };

const toSlots = (list: { name: string; phone: string }[]): Contact[] =>
  Array.from({ length: SLOTS }, (_, i) => ({ id: String(i + 1), name: list[i]?.name ?? '', phone: list[i]?.phone ?? '' }));

/** Location for the alert, but never let a slow GPS fix hold up an SOS. */
const quickLocation = () => Promise.race([
  getCurrentLocation().catch(() => null),
  new Promise<null>((r) => setTimeout(() => r(null), 4000)),
]);

export default function SOSScreen({ navigation, route }: any) {
  const { pickup, destination, driver, rideId: riderRideId, status } = useRideStore();
  // Drivers pass their trip in; riders use their active ride.
  const rideId: string | null = route?.params?.rideId ?? (ACTIVE.includes(status) ? riderRideId : null);
  const live = isLiveSession();
  const [contacts, setContacts] = useState<Contact[]>(toSlots([]));
  const [savingContacts, setSavingContacts] = useState(false);
  const [sending, setSending] = useState(false);
  const [open, setOpen] = useState<OpenAlert | null>(null);
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    AsyncStorage.getItem(CONTACTS_KEY).then((v) => { if (v) setContacts(toSlots(JSON.parse(v))); }).catch(() => {});
    AsyncStorage.getItem(OPEN_ALERT_KEY).then((v) => {
      const a = v ? (JSON.parse(v) as OpenAlert) : null;
      if (a && Date.now() - a.at < 6 * 3600e3) setOpen(a);
    }).catch(() => {});
    if (live) getEmergencyContacts().then((r) => { if (r.data.contacts?.length) setContacts(toSlots(r.data.contacts)); }).catch(() => {});
    const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1800, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, []);

  const update = (id: string, field: 'name' | 'phone', value: string) =>
    setContacts((prev) => prev.map((c) => (c.id === id ? { ...c, [field]: value } : c)));

  const filled = contacts.filter((c) => c.name.trim() || c.phone.trim());

  const saveContacts = async () => {
    const list = filled.map((c) => ({ name: c.name.trim(), phone: c.phone.trim() }));
    if (list.some((c) => !c.name || !c.phone)) {
      Alert.alert('Finish the contact', 'Each emergency contact needs a name and a phone number.');
      return;
    }
    setSavingContacts(true);
    try {
      let saved = list;
      if (live) saved = (await saveEmergencyContacts(list)).data.contacts;
      setContacts(toSlots(saved));
      await AsyncStorage.setItem(CONTACTS_KEY, JSON.stringify(saved)).catch(() => {});
      Alert.alert('Contacts saved', live
        ? 'If you press SOS, they get a text with your location and trip details.'
        : 'Saved on this device. Sign in so SOS can text them.');
    } catch (err: any) {
      Alert.alert("Couldn't save contacts", err?.response?.data?.error ?? 'Check your connection and try again.');
    } finally {
      setSavingContacts(false);
    }
  };

  const call = (number: string) => Linking.openURL(`tel:${number}`).catch(() => Alert.alert('Call', `Dial ${number} on your phone.`));

  const remember = (a: OpenAlert | null) => {
    setOpen(a);
    (a ? AsyncStorage.setItem(OPEN_ALERT_KEY, JSON.stringify(a)) : AsyncStorage.removeItem(OPEN_ALERT_KEY)).catch(() => {});
  };

  const send = async () => {
    setSending(true);
    try {
      const at = await quickLocation();
      const { data } = await sendSos({ rideId, ...(at ? { latitude: at.latitude, longitude: at.longitude } : {}) });
      remember({
        id: data.alert.id, contactsNotified: data.contactsNotified ?? 0,
        contactsTotal: data.contactsTotal ?? data.contactsNotified ?? 0, smsLimited: data.smsLimited, at: Date.now(),
      });
    } catch (err: any) {
      // The alert didn't go through: the phone call is the fallback.
      Alert.alert("SOS didn't send", `${err?.response?.data?.error ?? 'No connection.'} Call the police now.`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Call 191', style: 'destructive', onPress: () => call('191') },
      ]);
    } finally {
      setSending(false);
    }
  };

  const triggerSOS = () => {
    if (sending) return;
    if (!live) {
      Alert.alert('Call the police?', 'Sign in to also text your emergency contacts. For now this calls Ghana Police on 191.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Call 191', style: 'destructive', onPress: () => call('191') },
      ]);
      return;
    }
    const who = filled.length
      ? `text your ${filled.length === 1 ? 'emergency contact' : `${filled.length} emergency contacts`} your location${rideId ? ' and trip details' : ''}`
      : 'share your location';
    Alert.alert('Send an SOS?', `We'll ${who} and alert the MABS safety team. If you're in danger, call the police too.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Call 191', onPress: () => call('191') },
      { text: 'Send SOS', style: 'destructive', onPress: send },
    ]);
  };

  const imSafe = () => {
    if (!open) return;
    Alert.alert("Mark yourself safe?", open.contactsNotified ? 'Your contacts will get a text saying you are safe.' : 'This closes the alert.', [
      { text: 'Not yet', style: 'cancel' },
      {
        text: "I'm safe",
        onPress: async () => {
          try { await markSosSafe(open.id); } catch (err: any) {
            if (err?.response?.status !== 404) { Alert.alert("Couldn't update", 'Check your connection and try again.'); return; }
          }
          remember(null);
        },
      },
    ]);
  };

  // Previously claimed the trip was "sent" without sending anything — now opens the share sheet.
  const shareTrip = async () => {
    const lines = [
      'I am on a MABS ride.',
      driver ? `Driver: ${driver.name}, ${driver.vehicleColor ?? ''} ${driver.vehicleMake ?? ''} ${driver.plateNumber ?? ''}` : null,
      pickup ? `From: ${pickup.address}` : null,
      destination ? `To: ${destination.address}` : null,
    ].filter(Boolean);
    try { await Share.share({ message: lines.join('\n') }); } catch { /* dismissed */ }
  };

  const sentLine = open
    ? open.smsLimited
      ? 'The MABS safety team has been alerted. (Contacts were already texted several times today.)'
      : open.contactsNotified
        ? `${open.contactsNotified} of ${open.contactsTotal} ${open.contactsTotal === 1 ? 'contact' : 'contacts'} texted · MABS safety team alerted`
        : 'MABS safety team alerted. Add emergency contacts below so they get a text next time.'
    : '';

  return (
    <Screen header={<AppBar title="Safety" subtitle="Help is one tap away" onBack={() => navigation.goBack()} />}>
      {open ? (
        <Card style={styles.sentCard}>
          <Row gap={space.sm} align="flex-start">
            <Icon name="siren" size={24} color={colors.danger} />
            <View style={{ flex: 1 }}>
              <Txt variant="h3" color={colors.danger}>SOS sent</Txt>
              <Txt variant="small" color={colors.ink} style={{ marginTop: 2 }}>{sentLine}</Txt>
            </View>
          </Row>
          <Row gap={space.xs} style={{ marginTop: space.md }}>
            <Button title="Call 191" variant="danger" size="md" icon="call" onPress={() => call('191')} style={{ flex: 1 }} />
            <Button title="I'm safe" variant="secondary" size="md" icon="check-circle" onPress={imSafe} style={{ flex: 1 }} />
          </Row>
        </Card>
      ) : null}

      <Card style={styles.sosCard}>
        <Pressable onPress={triggerSOS} accessibilityRole="button" accessibilityLabel="Emergency SOS" style={styles.sosWrap} disabled={sending}>
          <Animated.View style={[styles.sosRing, {
            opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0] }),
            transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.45] }) }],
          }]} />
          <View style={[styles.sosBtn, sending && { opacity: 0.7 }]}>
            <Icon name="siren" size={30} color={colors.white} />
            <Txt variant="h2" color={colors.white} style={{ letterSpacing: 2 }}>{sending ? '…' : 'SOS'}</Txt>
          </View>
        </Pressable>
        <Txt variant="small" align="center" style={{ marginTop: space.md, maxWidth: 300 }}>
          {sending ? 'Sending your alert…' : live ? 'Tap to alert your emergency contacts and the MABS safety team' : 'Tap to call Ghana Police (191)'}
        </Txt>
        <Row gap={space.xs} style={{ marginTop: space.lg }}>
          {HOTLINES.map((h) => (
            <Pressable key={h.number} onPress={() => call(h.number)} style={styles.hotline} accessibilityRole="button" accessibilityLabel={`Call ${h.label} ${h.number}`}>
              <Txt variant="h3">{h.number}</Txt>
              <Txt variant="caption">{h.label}</Txt>
            </Pressable>
          ))}
        </Row>
      </Card>

      <ListGroup style={{ marginTop: space.lg }}>
        <ListItem icon="share" tone="gold" title="Share my trip" subtitle="Send your driver and route details" onPress={shareTrip} />
      </ListGroup>

      <SectionHeader title="Emergency contacts" />
      <Card style={{ gap: space.lg }}>
        <Txt variant="small">Up to {SLOTS} people. They get a text with your location when you press SOS.</Txt>
        {contacts.map((c, i) => (
          <View key={c.id} style={{ gap: space.xs }}>
            <Txt variant="smallStrong" color={colors.inkSoft}>Contact {i + 1}{i > 0 ? ' (optional)' : ''}</Txt>
            <TextField placeholder="Name" value={c.name} onChangeText={(v) => update(c.id, 'name', v)}
              prefix={<Icon name="user" size={18} color={colors.muted} />} />
            <TextField placeholder="Phone number, e.g. 024 123 4567" keyboardType="phone-pad" value={c.phone} onChangeText={(v) => update(c.id, 'phone', v)}
              prefix={<Icon name="call" size={18} color={colors.muted} />} />
          </View>
        ))}
        <Button title="Save contacts" variant="dark" size="md" onPress={saveContacts} loading={savingContacts} />
      </Card>

      <SectionHeader title="Ride safe" />
      <Card style={{ gap: space.md }}>
        {TIPS.map((tip) => (
          <Row key={tip} gap={space.sm} align="flex-start">
            <Icon name="check-circle" size={18} color={colors.success} style={{ marginTop: 2 }} />
            <Txt variant="small" color={colors.ink} style={{ flex: 1 }}>{tip}</Txt>
          </Row>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  sentCard: { marginBottom: space.lg, backgroundColor: colors.dangerSoft, borderColor: colors.danger, borderWidth: 1 },
  sosCard: { alignItems: 'center', paddingVertical: space.xxl },
  sosWrap: { width: 150, height: 150, alignItems: 'center', justifyContent: 'center' },
  sosRing: { position: 'absolute', width: 150, height: 150, borderRadius: 75, backgroundColor: colors.danger },
  sosBtn: {
    width: 128, height: 128, borderRadius: 64, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center',
    gap: 2, ...shadow.md,
  },
  hotline: {
    flex: 1, alignItems: 'center', paddingVertical: space.sm, paddingHorizontal: space.md, borderRadius: 14,
    backgroundColor: colors.surfaceAlt,
  },
});
