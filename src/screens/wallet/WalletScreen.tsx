import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, TextInput, Modal, Alert,
} from 'react-native';
import { COLORS } from '../../utils/constants';

const MOMO_PROVIDERS = [
  { id: 'mtn', name: 'MTN MoMo', icon: '🟡', color: '#FFC107' },
  { id: 'vodafone', name: 'Vodafone Cash', icon: '🔴', color: '#E53935' },
  { id: 'airteltigo', name: 'AirtelTigo Money', icon: '🔵', color: '#1565C0' },
];

export default function WalletScreen({ navigation }: any) {
  const [balance] = useState(45.50);
  const [topupModal, setTopupModal] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState('mtn');
  const [momoNumber, setMomoNumber] = useState('');
  const [amount, setAmount] = useState('');
  const [payMethod, setPayMethod] = useState<'wallet' | 'momo' | 'cash'>('momo');

  const handleTopup = () => {
    if (!momoNumber || !amount) { Alert.alert('Missing fields', 'Please enter your MoMo number and amount.'); return; }
    if (momoNumber.replace(/\s/g, '').length < 9) { Alert.alert('Invalid number', 'Enter a valid Ghana phone number.'); return; }
    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum < 1) { Alert.alert('Invalid amount', 'Minimum top-up is GH₵1.'); return; }
    Alert.alert(
      'Confirm Top-up',
      `GH₵${amount} will be deducted from your ${MOMO_PROVIDERS.find(p => p.id === selectedProvider)?.name} number +233${momoNumber}. Confirm on your phone.`,
      [
        { text: 'Cancel' },
        { text: 'Confirm', onPress: () => { setTopupModal(false); setMomoNumber(''); setAmount(''); } },
      ]
    );
  };

  const TRANSACTIONS = [
    { id: 't1', type: 'debit', desc: 'Ride to Accra Mall', amount: -28, date: 'Today' },
    { id: 't2', type: 'credit', desc: 'Top-up via MTN MoMo', amount: 50, date: 'Yesterday' },
    { id: 't3', type: 'credit', desc: 'Referral bonus', amount: 10, date: 'Mon' },
    { id: 't4', type: 'debit', desc: 'Ride to Airport', amount: -35, date: 'Sun' },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.back}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Wallet</Text>
        <View style={{ width: 32 }} />
      </View>

      {/* Balance card */}
      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>MABS Wallet Balance</Text>
        <Text style={styles.balanceAmount}>GH₵ {balance.toFixed(2)}</Text>
        <TouchableOpacity style={styles.topupBtn} onPress={() => setTopupModal(true)}>
          <Text style={styles.topupBtnText}>+ Top Up</Text>
        </TouchableOpacity>
      </View>

      {/* Payment method */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Default Payment Method</Text>
        {[
          { id: 'wallet', label: 'MABS Wallet', icon: '💜' },
          { id: 'momo', label: 'Mobile Money', icon: '📱' },
          { id: 'cash', label: 'Cash', icon: '💵' },
        ].map((m) => (
          <TouchableOpacity
            key={m.id}
            style={[styles.methodRow, payMethod === m.id && styles.methodRowActive]}
            onPress={() => setPayMethod(m.id as any)}>
            <Text style={styles.methodIcon}>{m.icon}</Text>
            <Text style={[styles.methodLabel, payMethod === m.id && styles.methodLabelActive]}>{m.label}</Text>
            <View style={[styles.radio, payMethod === m.id && styles.radioActive]}>
              {payMethod === m.id && <View style={styles.radioDot} />}
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {/* MoMo providers */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Mobile Money Providers</Text>
        <View style={styles.providerRow}>
          {MOMO_PROVIDERS.map((p) => (
            <TouchableOpacity
              key={p.id}
              style={[styles.providerCard, selectedProvider === p.id && styles.providerCardActive]}
              onPress={() => setSelectedProvider(p.id)}>
              <Text style={styles.providerIcon}>{p.icon}</Text>
              <Text style={[styles.providerName, selectedProvider === p.id && styles.providerNameActive]}>{p.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Transactions */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Recent Transactions</Text>
        {TRANSACTIONS.map((t) => (
          <View key={t.id} style={styles.txRow}>
            <View style={[styles.txIcon, { backgroundColor: t.type === 'credit' ? '#E8F5E9' : '#FFEBEE' }]}>
              <Text>{t.type === 'credit' ? '↓' : '↑'}</Text>
            </View>
            <View style={styles.txInfo}>
              <Text style={styles.txDesc}>{t.desc}</Text>
              <Text style={styles.txDate}>{t.date}</Text>
            </View>
            <Text style={[styles.txAmount, { color: t.type === 'credit' ? '#388E3C' : COLORS.error }]}>
              {t.amount > 0 ? '+' : ''}GH₵{Math.abs(t.amount)}
            </Text>
          </View>
        ))}
      </View>

      {/* Top-up Modal */}
      <Modal visible={topupModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Top Up Wallet</Text>
            <Text style={styles.label}>Select Provider</Text>
            <View style={styles.providerRow}>
              {MOMO_PROVIDERS.map((p) => (
                <TouchableOpacity
                  key={p.id}
                  style={[styles.providerCard, selectedProvider === p.id && styles.providerCardActive]}
                  onPress={() => setSelectedProvider(p.id)}>
                  <Text style={styles.providerIcon}>{p.icon}</Text>
                  <Text style={[styles.providerName, selectedProvider === p.id && styles.providerNameActive]}>{p.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.label}>MoMo Number</Text>
            <View style={styles.phoneRow}>
              <View style={styles.prefix}><Text style={styles.prefixText}>🇬🇭 +233</Text></View>
              <TextInput style={styles.phoneInput} placeholder="XX XXX XXXX" keyboardType="phone-pad" value={momoNumber} onChangeText={setMomoNumber} />
            </View>
            <Text style={styles.label}>Amount (GH₵)</Text>
            <TextInput style={styles.input} placeholder="e.g. 50" keyboardType="numeric" value={amount} onChangeText={setAmount} />
            <View style={styles.quickAmounts}>
              {['10', '20', '50', '100'].map((a) => (
                <TouchableOpacity key={a} style={[styles.quickBtn, amount === a && styles.quickBtnActive]} onPress={() => setAmount(a)}>
                  <Text style={[styles.quickBtnText, amount === a && styles.quickBtnTextActive]}>GH₵{a}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity style={styles.confirmBtn} onPress={handleTopup}>
              <Text style={styles.confirmBtnText}>Confirm Top-up</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setTopupModal(false)}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  balanceCard: {
    margin: 16, borderRadius: 20, padding: 24,
    backgroundColor: COLORS.primary, alignItems: 'center',
  },
  balanceLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 14, marginBottom: 8 },
  balanceAmount: { color: COLORS.white, fontSize: 40, fontWeight: '900', marginBottom: 20 },
  topupBtn: { backgroundColor: COLORS.white, borderRadius: 12, paddingHorizontal: 32, paddingVertical: 12 },
  topupBtnText: { color: COLORS.primary, fontWeight: '800', fontSize: 15 },
  card: {
    backgroundColor: COLORS.white, borderRadius: 16, padding: 16,
    marginHorizontal: 16, marginBottom: 16,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 14 },
  methodRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 12, borderRadius: 10, paddingHorizontal: 8, marginBottom: 4,
  },
  methodRowActive: { backgroundColor: '#FFF3CC' },
  methodIcon: { fontSize: 22 },
  methodLabel: { flex: 1, fontSize: 15, color: COLORS.text, fontWeight: '500' },
  methodLabelActive: { color: COLORS.primary, fontWeight: '700' },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: COLORS.lightGray, justifyContent: 'center', alignItems: 'center' },
  radioActive: { borderColor: COLORS.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.primary },
  providerRow: { flexDirection: 'row', gap: 8 },
  providerCard: { flex: 1, borderRadius: 10, borderWidth: 1.5, borderColor: COLORS.lightGray, padding: 10, alignItems: 'center' },
  providerCardActive: { borderColor: COLORS.primary, backgroundColor: '#FFF3CC' },
  providerIcon: { fontSize: 22, marginBottom: 4 },
  providerName: { fontSize: 10, color: COLORS.textLight, fontWeight: '600', textAlign: 'center' },
  providerNameActive: { color: COLORS.primary },
  txRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.lightGray },
  txIcon: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  txInfo: { flex: 1 },
  txDesc: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  txDate: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
  txAmount: { fontSize: 15, fontWeight: '800' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: COLORS.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
  modalTitle: { fontSize: 20, fontWeight: '800', color: COLORS.text, marginBottom: 20, textAlign: 'center' },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 8, marginTop: 14 },
  phoneRow: { flexDirection: 'row', borderWidth: 1.5, borderColor: COLORS.lightGray, borderRadius: 12, overflow: 'hidden', marginBottom: 4 },
  prefix: { backgroundColor: COLORS.lightGray, paddingHorizontal: 12, justifyContent: 'center' },
  prefixText: { fontSize: 13, fontWeight: '600', color: COLORS.primary },
  phoneInput: { flex: 1, paddingHorizontal: 12, fontSize: 15, color: COLORS.text, height: 50 },
  input: { borderWidth: 1.5, borderColor: COLORS.lightGray, borderRadius: 12, paddingHorizontal: 14, height: 50, fontSize: 15, color: COLORS.text },
  quickAmounts: { flexDirection: 'row', gap: 8, marginTop: 12, marginBottom: 20 },
  quickBtn: { flex: 1, borderWidth: 1.5, borderColor: COLORS.lightGray, borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  quickBtnActive: { borderColor: COLORS.primary, backgroundColor: '#FFF3CC' },
  quickBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.textLight },
  quickBtnTextActive: { color: COLORS.primary },
  confirmBtn: { backgroundColor: COLORS.primary, borderRadius: 12, paddingVertical: 16, alignItems: 'center', marginBottom: 12 },
  confirmBtnText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  cancelText: { textAlign: 'center', color: COLORS.textLight, fontSize: 14 },
});
