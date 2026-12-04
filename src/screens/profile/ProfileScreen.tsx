import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { fromApiUser, useAuthStore } from '../../store/authStore';
import { savePlace, updateProfile, uploadProfilePhoto } from '../../services/api';
import DriverDocuments from '../../components/DriverDocuments';
import { isLiveSession } from '../../services/socket';
import PlacePicker, { PickedPlace } from '../../components/PlacePicker';
import AnimatedAvatar from '../../components/AnimatedAvatar';
import { DEMO_FALLBACKS } from '../../utils/devMode';
import {
  Alert, AppBar, Badge, Button, Card, colors, Icon, IconName, ListGroup, ListItem, Row, Screen, SectionHeader,
  space, TextField, Txt, useResponsive,
} from '../../ui';

type MenuEntry = { icon: IconName; label: string; subtitle?: string; screen: string; tone?: 'gold' | 'neutral' };

export default function ProfileScreen({ navigation }: any) {
  const { isTablet } = useResponsive();
  const { user, updateUser, logout } = useAuthStore();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [saving, setSaving] = useState(false);
  const [picking, setPicking] = useState<'home' | 'work' | null>(null);
  const live = isLiveSession();

  useEffect(() => {
    setName(user?.name ?? '');
    setEmail(user?.email ?? '');
  }, [user]);

  // Saved to the server for real accounts (it used to change only this phone).
  const handleSave = async () => {
    if (!name.trim()) { Alert.alert('Name required', 'Please enter your name.'); return; }
    if (!live) { updateUser({ name: name.trim(), email: email.trim() }); setEditing(false); return; }
    setSaving(true);
    try {
      const res = await updateProfile({ name: name.trim(), email: email.trim() });
      const raw = res.data.user ?? res.data.driver;
      updateUser(fromApiUser(raw, user?.role));
      setEditing(false);
    } catch (err: any) {
      Alert.alert("Couldn't save", err?.response?.data?.error ?? 'Check your connection and try again.');
    } finally {
      setSaving(false);
    }
  };

  const setPlace = async (label: 'home' | 'work', p: PickedPlace | null) => {
    setPicking(null);
    const local = { ...(user?.savedPlaces ?? {}) };
    if (p) local[label] = { address: p.address, latitude: p.latitude, longitude: p.longitude }; else delete local[label];
    if (!live) { updateUser({ savedPlaces: local }); return; }
    try {
      const res = await savePlace(label, p ? { address: p.address, lat: p.latitude, lng: p.longitude } : null);
      updateUser({ savedPlaces: fromApiUser(res.data.user).savedPlaces });
    } catch (err: any) {
      Alert.alert("Couldn't save place", err?.response?.data?.error ?? 'Check your connection and try again.');
    }
  };

  const handlePickPhoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Allow photo access to change your profile picture.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7,
    });
    if (result.canceled || !result.assets[0]) return;
    const uri = result.assets[0].uri;
    updateUser({ profilePhoto: uri }); // show it right away
    if (!live) return;
    try {
      const res = await uploadProfilePhoto(uri);
      updateUser({ profilePhoto: res.data.profilePhoto });
    } catch (err: any) {
      Alert.alert("Couldn't upload photo", err?.response?.data?.error ?? 'Check your connection and try again.');
    }
  };

  const handleLogout = () => {
    Alert.alert('Log out?', 'You can sign back in any time with your phone number.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => logout() },
    ]);
  };

  const displayName = user?.name ?? 'Rider';
  const idLabel = user?.idType === 'ghana_card' ? 'Ghana Card' : user?.idType ? "Voter's ID" : null;

  const isDriver = user?.role === 'driver';
  const menu: MenuEntry[] = [
    ...(isDriver ? [] : [
      { icon: 'award' as IconName, label: 'Rewards', subtitle: 'Points, tiers and perks', screen: 'Loyalty', tone: 'gold' as const },
      { icon: 'gift' as IconName, label: 'Refer a friend', subtitle: 'Give GH₵10, get GH₵10', screen: 'Referral', tone: 'gold' as const },
    ]),
    { icon: 'bell', label: 'Notifications', screen: 'Notifications' },
    { icon: 'shield', label: 'Safety', subtitle: 'Emergency contacts and SOS', screen: 'SOS' },
    { icon: 'settings', label: 'Settings', screen: 'Settings' },
    // Real admins (users.is_admin), plus a demo version in dev builds when signed out.
    ...((user?.isAdmin || (DEMO_FALLBACKS && !live)) && !isDriver ? [{
      icon: 'dashboard' as IconName, label: 'Admin dashboard',
      subtitle: user?.isAdmin ? 'SOS alerts, drivers, bookings' : 'Demo data (dev build)', screen: 'AdminDashboard',
    }] : []),
  ];

  const header = (
    <Card style={styles.headerCard}>
      <Pressable onPress={handlePickPhoto} accessibilityLabel="Change profile photo" style={styles.avatarWrap}>
        <AnimatedAvatar name={displayName} photoUri={user?.profilePhoto} size={76} />
        <View style={styles.cameraBadge}><Icon name="camera" size={13} color={colors.espresso} strokeWidth={2.4} /></View>
      </Pressable>
      <View style={{ flex: 1, gap: 4 }}>
        <Txt variant="h2" numberOfLines={1}>{displayName}</Txt>
        <Txt variant="small">{user?.phone}</Txt>
        <Row gap={space.xs} style={{ marginTop: 4, flexWrap: 'wrap' }}>
          <Badge label={`${(user?.rating ?? 5).toFixed(1)} rating`} tone="gold" icon="star" />
          {isDriver
            ? <Badge label={user?.applicationStatus === 'approved' ? 'Approved driver' : user?.applicationStatus === 'rejected' ? 'Not approved' : 'Under review'}
                tone={user?.applicationStatus === 'approved' ? 'success' : user?.applicationStatus === 'rejected' ? 'danger' : 'warning'} />
            : idLabel ? <Badge label="ID verified" tone="success" icon="check" /> : null}
        </Row>
      </View>
    </Card>
  );

  const details = (
    <>
      <SectionHeader title="Personal details" action={editing ? 'Cancel' : 'Edit'} onAction={() => { setEditing(!editing); setName(user?.name ?? ''); setEmail(user?.email ?? ''); }} />
      <Card>
        {editing ? (
          <View style={{ gap: space.md }}>
            <TextField label="Full name" value={name} onChangeText={setName} />
            <TextField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="you@email.com" />
            <Button title="Save changes" size="md" onPress={handleSave} loading={saving} />
          </View>
        ) : (
          <View style={{ gap: space.md }}>
            {[
              ['Full name', user?.name],
              ['Phone', user?.phone],
              ['Email', user?.email || 'Not added'],
              ...(idLabel ? [[idLabel, user?.idNumber]] : []),
            ].map(([k, v]) => (
              <View key={k}>
                <Txt variant="caption">{k}</Txt>
                <Txt variant="bodyStrong" color={v === 'Not added' ? colors.muted : colors.ink}>{v}</Txt>
              </View>
            ))}
          </View>
        )}
      </Card>

      {isDriver ? (
        <>
          <SectionHeader title="Your vehicle" />
          {(user?.vehicles ?? []).length ? (
            <ListGroup>
              {(user?.vehicles ?? []).map((v) => (
                <ListItem key={v.id} icon={(['saloon', 'suv', 'pickup', 'minivan', 'bus'].includes(v.vehicleType) ? v.vehicleType : 'car') as IconName} tone="gold"
                  title={`${v.color} ${v.make} ${v.model}`} subtitle={`${v.plateNumber} · ${v.year}`}
                  right={<Badge label={v.isVerified ? 'Verified' : 'Pending'} tone={v.isVerified ? 'success' : 'warning'} />} />
              ))}
            </ListGroup>
          ) : (
            <Card variant="flat"><Txt variant="small">No vehicle on file.</Txt></Card>
          )}
          {user?.licenseNumber ? <Txt variant="caption" style={{ marginTop: space.xs }}>Licence {user.licenseNumber}</Txt> : null}
          <SectionHeader title="Documents" />
          <DriverDocuments />
        </>
      ) : null}

      {isDriver ? null : <SectionHeader title="Saved places" />}
      {isDriver ? null : (
        <ListGroup>
          {(['home', 'work'] as const).map((k) => {
            const p = user?.savedPlaces?.[k];
            return (
              <ListItem
                key={k}
                icon={k}
                tone="gold"
                title={k === 'home' ? 'Home' : 'Work'}
                subtitle={p?.address ?? (k === 'home' ? 'Add your home address' : 'Add your work address')}
                onPress={() => setPicking(k)}
                right={p ? <Button title="Remove" variant="ghost" size="sm" full={false} onPress={() => setPlace(k, null)} /> : undefined}
              />
            );
          })}
        </ListGroup>
      )}
      <PlacePicker
        visible={!!picking}
        title={picking === 'work' ? 'Set work address' : 'Set home address'}
        onClose={() => setPicking(null)}
        onPick={(p) => picking && setPlace(picking, p)}
      />
    </>
  );

  const more = (
    <>
      <SectionHeader title="More" />
      <ListGroup>
        {menu.map((m) => (
          <ListItem key={m.label} icon={m.icon} tone={m.tone ?? 'neutral'} title={m.label} subtitle={m.subtitle} onPress={() => navigation.navigate(m.screen)} />
        ))}
      </ListGroup>
      <ListGroup style={{ marginTop: space.md }}>
        <ListItem icon="logout" title="Log out" destructive onPress={handleLogout} chevron={false} />
      </ListGroup>
      <Txt variant="caption" align="center" style={{ marginTop: space.lg }}>MABS v1.0.0</Txt>
    </>
  );

  return (
    <Screen
      tabBarSpace
      width={isTablet ? 'wide' : 'content'}
      header={<AppBar title="Account" large />}>
      {isTablet ? (
        <Row align="flex-start" gap={space.xl}>
          <View style={{ flex: 1 }}>{header}{details}</View>
          <View style={{ width: 380 }}>{more}</View>
        </Row>
      ) : (
        <>{header}{details}{more}</>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerCard: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  avatarWrap: { width: 76, height: 76 },
  cameraBadge: {
    position: 'absolute', right: -2, bottom: -2, width: 28, height: 28, borderRadius: 14, backgroundColor: colors.gold,
    alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: colors.surface,
  },
});
