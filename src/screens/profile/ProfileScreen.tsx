import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  TextInput, ScrollView, Alert, Image,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { COLORS } from '../../utils/constants';
import { useAuthStore } from '../../store/authStore';

export default function ProfileScreen({ navigation }: any) {
  const { user, updateUser, logout } = useAuthStore();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [homeAddr, setHomeAddr] = useState('');
  const [workAddr, setWorkAddr] = useState('');
  const [saving, setSaving] = useState(false);

  // Sync form when user changes
  useEffect(() => {
    setName(user?.name ?? '');
    setEmail(user?.email ?? '');
  }, [user]);

  const handleSave = async () => {
    if (!name.trim()) { Alert.alert('Name required', 'Please enter your name.'); return; }
    setSaving(true);
    try {
      updateUser({ name: name.trim(), email: email.trim() });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const handlePickPhoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Allow photo access to change your profile picture.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]) {
      updateUser({ profilePhoto: result.assets[0].uri });
    }
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure?', [
      { text: 'Cancel' },
      { text: 'Logout', style: 'destructive', onPress: () => { logout(); } },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Avatar */}
      <View style={styles.avatarSection}>
        <TouchableOpacity onPress={handlePickPhoto}>
          {user?.profilePhoto ? (
            <Image source={{ uri: user.profilePhoto }} style={styles.avatarImage} />
          ) : (
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{user?.name?.[0] ?? '?'}</Text>
            </View>
          )}
          <View style={styles.cameraOverlay}>
            <Text style={styles.cameraIcon}>📷</Text>
          </View>
        </TouchableOpacity>
        <View style={styles.ratingBadge}>
          <Text style={styles.ratingText}>⭐ {user?.rating ?? 5.0}</Text>
        </View>
      </View>

      {/* Info */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Personal Info</Text>
          <TouchableOpacity onPress={() => editing ? handleSave() : setEditing(true)} disabled={saving}>
            <Text style={styles.editBtn}>{saving ? 'Saving...' : editing ? 'Save' : 'Edit'}</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.label}>Full Name</Text>
        <TextInput style={[styles.input, !editing && styles.inputDisabled]} value={name} onChangeText={setName} editable={editing} />

        <Text style={styles.label}>Phone</Text>
        <TextInput style={[styles.input, styles.inputDisabled]} value={user?.phone} editable={false} />

        <Text style={styles.label}>Email</Text>
        <TextInput style={[styles.input, !editing && styles.inputDisabled]} value={email} onChangeText={setEmail} editable={editing} keyboardType="email-address" />

        <Text style={styles.label}>ID Type</Text>
        <TextInput style={[styles.input, styles.inputDisabled]} value={user?.idType === 'ghana_card' ? 'Ghana Card' : "Voter's ID"} editable={false} />

        <Text style={styles.label}>ID Number</Text>
        <TextInput style={[styles.input, styles.inputDisabled]} value={user?.idNumber} editable={false} />
      </View>

      {/* Saved Places */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Saved Places</Text>
        <View style={styles.placeRow}>
          <Text style={styles.placeIcon}>🏠</Text>
          <View style={styles.placeInfo}>
            <Text style={styles.placeLabel}>Home</Text>
            <TextInput style={styles.placeInput} placeholder="Add home address" value={homeAddr} onChangeText={setHomeAddr} />
          </View>
        </View>
        <View style={styles.placeRow}>
          <Text style={styles.placeIcon}>💼</Text>
          <View style={styles.placeInfo}>
            <Text style={styles.placeLabel}>Work</Text>
            <TextInput style={styles.placeInput} placeholder="Add work address" value={workAddr} onChangeText={setWorkAddr} />
          </View>
        </View>
      </View>

      {/* Actions */}
      <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('Notifications')}>
        <Text style={styles.menuIcon}>🔔</Text>
        <Text style={styles.menuText}>Notifications</Text>
        <Text style={styles.menuArrow}>›</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('Loyalty')}>
        <Text style={styles.menuIcon}>⭐</Text>
        <Text style={styles.menuText}>Loyalty Points & Rewards</Text>
        <Text style={styles.menuArrow}>›</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('RideHistory')}>
        <Text style={styles.menuIcon}>🕐</Text>
        <Text style={styles.menuText}>Ride History</Text>
        <Text style={styles.menuArrow}>›</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('Wallet')}>
        <Text style={styles.menuIcon}>💳</Text>
        <Text style={styles.menuText}>Wallet & Payments</Text>
        <Text style={styles.menuArrow}>›</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('Referral')}>
        <Text style={styles.menuIcon}>🎁</Text>
        <Text style={styles.menuText}>Refer & Earn</Text>
        <Text style={styles.menuArrow}>›</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('Settings')}>
        <Text style={styles.menuIcon}>⚙️</Text>
        <Text style={styles.menuText}>Settings</Text>
        <Text style={styles.menuArrow}>›</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('AdminDashboard')}>
        <Text style={styles.menuIcon}>📊</Text>
        <Text style={styles.menuText}>Admin Dashboard</Text>
        <Text style={styles.menuArrow}>›</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 20, paddingBottom: 40 },
  avatarSection: { alignItems: 'center', marginBottom: 24, marginTop: 16 },
  avatar: {
    width: 88, height: 88, borderRadius: 44,
    backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center',
    marginBottom: 8,
  },
  avatarImage: { width: 88, height: 88, borderRadius: 44, marginBottom: 8 },
  avatarText: { fontSize: 36, fontWeight: '800', color: COLORS.white },
  cameraOverlay: {
    position: 'absolute', bottom: 8, right: 0,
    backgroundColor: COLORS.white, borderRadius: 12, padding: 2,
    borderWidth: 1, borderColor: COLORS.lightGray,
  },
  cameraIcon: { fontSize: 14 },
  editAvatarBtn: { marginBottom: 8 },
  editAvatarText: { color: COLORS.primary, fontWeight: '600', fontSize: 14 },
  ratingBadge: { backgroundColor: '#FFF3CC', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 4 },
  ratingText: { fontSize: 14, fontWeight: '700', color: COLORS.primary },
  card: {
    backgroundColor: COLORS.white, borderRadius: 16, padding: 16,
    marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  editBtn: { color: COLORS.primary, fontWeight: '700', fontSize: 14 },
  label: { fontSize: 12, color: COLORS.textLight, marginBottom: 4, marginTop: 10 },
  input: {
    borderWidth: 1.5, borderColor: COLORS.lightGray, borderRadius: 10,
    paddingHorizontal: 12, height: 46, fontSize: 14, color: COLORS.text,
  },
  inputDisabled: { backgroundColor: COLORS.background, color: COLORS.textLight },
  placeRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 },
  placeIcon: { fontSize: 22 },
  placeInfo: { flex: 1 },
  placeLabel: { fontSize: 12, color: COLORS.textLight, marginBottom: 2 },
  placeInput: { fontSize: 14, color: COLORS.text, borderBottomWidth: 1, borderBottomColor: COLORS.lightGray, paddingVertical: 4 },
  menuItem: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white,
    borderRadius: 14, padding: 16, marginBottom: 10,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1,
  },
  menuIcon: { fontSize: 20, marginRight: 12 },
  menuText: { flex: 1, fontSize: 15, color: COLORS.text, fontWeight: '500' },
  menuArrow: { fontSize: 20, color: COLORS.textLight },
  logoutBtn: {
    borderWidth: 1.5, borderColor: COLORS.error, borderRadius: 12,
    paddingVertical: 14, alignItems: 'center', marginTop: 8,
  },
  logoutText: { color: COLORS.error, fontSize: 15, fontWeight: '700' },
});
