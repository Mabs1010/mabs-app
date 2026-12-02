import React, { useEffect, useRef, useState } from 'react';
import { Animated, Linking, Pressable, Share, StyleSheet, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRideStore } from '../../store/rideStore';
import {
  Alert, AppBar, Button, Card, colors, Icon, ListGroup, ListItem, Row, Screen, SectionHeader, shadow, space, TextField, Txt,
} from '../../ui';

const CONTACTS_KEY = 'sos_contacts';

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

export default function SOSScreen({ navigation }: any) {
  const { pickup, destination, driver } = useRideStore();
  const [contacts, setContacts] = useState([
    { id: '1', name: '', phone: '' },
    { id: '2', name: '', phone: '' },
  ]);
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    AsyncStorage.getItem(CONTACTS_KEY).then((v) => { if (v) setContacts(JSON.parse(v)); }).catch(() => {});
    const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1800, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, []);

  const update = (id: string, field: 'name' | 'phone', value: string) =>
    setContacts((prev) => prev.map((c) => (c.id === id ? { ...c, [field]: value } : c)));

  // Previously "Saved" was shown without saving anything.
  const saveContacts = async () => {
    await AsyncStorage.setItem(CONTACTS_KEY, JSON.stringify(contacts)).catch(() => {});
    Alert.alert('Contacts saved', 'Your emergency contacts are stored on this device.');
  };

  const call = (number: string) => Linking.openURL(`tel:${number}`).catch(() => Alert.alert('Call', `Dial ${number} on your phone.`));

  const triggerSOS = () => {
    Alert.alert('Call the police?', 'This will call Ghana Police on 191.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Call 191', style: 'destructive', onPress: () => call('191') },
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

  return (
    <Screen header={<AppBar title="Safety" subtitle="Help is one tap away" onBack={() => navigation.goBack()} />}>
      <Card style={styles.sosCard}>
        <Pressable onPress={triggerSOS} accessibilityRole="button" accessibilityLabel="Emergency SOS" style={styles.sosWrap}>
          <Animated.View style={[styles.sosRing, {
            opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0] }),
            transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.45] }) }],
          }]} />
          <View style={styles.sosBtn}>
            <Icon name="siren" size={30} color={colors.white} />
            <Txt variant="h2" color={colors.white} style={{ letterSpacing: 2 }}>SOS</Txt>
          </View>
        </Pressable>
        <Txt variant="small" align="center" style={{ marginTop: space.md }}>Tap to call Ghana Police (191)</Txt>
        <Row gap={space.xs} style={{ marginTop: space.lg }}>
          {HOTLINES.map((h) => (
            <Pressable key={h.number} onPress={() => call(h.number)} style={styles.hotline}>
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
        {contacts.map((c, i) => (
          <View key={c.id} style={{ gap: space.xs }}>
            <Txt variant="smallStrong" color={colors.inkSoft}>Contact {i + 1}</Txt>
            <TextField placeholder="Name" value={c.name} onChangeText={(v) => update(c.id, 'name', v)}
              prefix={<Icon name="user" size={18} color={colors.muted} />} />
            <TextField placeholder="Phone number" keyboardType="phone-pad" value={c.phone} onChangeText={(v) => update(c.id, 'phone', v)}
              prefix={<Icon name="call" size={18} color={colors.muted} />} />
          </View>
        ))}
        <Button title="Save contacts" variant="dark" size="md" onPress={saveContacts} />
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
