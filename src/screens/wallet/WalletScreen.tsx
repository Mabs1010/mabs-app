import React, { useEffect, useState } from 'react';
import { Linking, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { MOCK_TRANSACTIONS } from '../../utils/mockData';
import { getWallet, topUpWallet } from '../../services/api';
import { normalizeGhanaPhone } from '../../utils/phone';
import { DEMO_FALLBACKS } from '../../utils/devMode';
import { isLiveSession } from '../../services/socket';
import { usePaymentOptions } from '../../hooks/usePaymentOptions';
import {
  Alert, AppBar, Button, Chip, colors, EmptyState, GhanaFlag, IconButton, IconTile, ListGroup, ListItem, LogoMark,
  radius, RadioRow, Row, Screen, SectionHeader, shadow, space, TextField, Txt, useResponsive,
} from '../../ui';

// ids match the backend's MoMo channel names
const MOMO_PROVIDERS = [
  { id: 'mtn', name: 'MTN MoMo', short: 'MTN', color: '#FFCB05', fg: '#1C1410' },
  { id: 'vodafone', name: 'Telecel Cash', short: 'T', color: '#E60000', fg: '#FFFFFF' },
  { id: 'airteltigo', name: 'AirtelTigo Money', short: 'AT', color: '#1F3FA5', fg: '#FFFFFF' },
];

type WalletTx = typeof MOCK_TRANSACTIONS[number];

const fromApiTx = (t: any): WalletTx => ({
  id: t.id,
  type: t.type,
  desc: t.description ?? '',
  amount: t.type === 'debit' ? -Math.abs(Number(t.amount)) : Number(t.amount),
  date: t.created_at ? new Date(t.created_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '',
  icon: t.type === 'credit' ? 'phone' : 'car',
});

function ProviderMark({ p, size = 32 }: { p: typeof MOMO_PROVIDERS[number]; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: p.color, alignItems: 'center', justifyContent: 'center' }}>
      <Txt variant="caption" color={p.fg} style={{ fontSize: size * 0.32 }}>{p.short}</Txt>
    </View>
  );
}

export default function WalletScreen({ navigation }: any) {
  const { isTablet } = useResponsive();
  const demo = DEMO_FALLBACKS && !isLiveSession();
  const [balance, setBalance] = useState(demo ? 145.5 : 0);
  const [transactions, setTransactions] = useState<WalletTx[]>(demo ? MOCK_TRANSACTIONS : []);
  const [topupOpen, setTopupOpen] = useState(false);
  const [topupLoading, setTopupLoading] = useState(false);
  const [provider, setProvider] = useState('mtn');
  const [momoNumber, setMomoNumber] = useState('');
  const [amount, setAmount] = useState('');
  const { momo } = usePaymentOptions();
  const [payMethod, setPayMethod] = useState<'wallet' | 'momo' | 'cash'>('momo');
  useEffect(() => { if (!momo && payMethod === 'momo') setPayMethod('cash'); }, [momo, payMethod]);
  const [refreshing, setRefreshing] = useState(false);

  const loadWallet = async () => {
    try {
      const res = await getWallet();
      setBalance(Number(res.data.balance ?? 0));
      setTransactions((res.data.transactions ?? []).map(fromApiTx));
    } catch { /* keep demo data in dev / zero in release */ }
  };

  useEffect(() => { loadWallet(); }, []);

  const doTopup = async (phone: string, num: number) => {
    setTopupLoading(true);
    try {
      const res = await topUpWallet(num, phone, provider);
      setTopupOpen(false); setMomoNumber(''); setAmount('');
      if (res.data?.checkoutUrl) {
        // Production: the user approves on Hubtel's page; the wallet is credited when Hubtel confirms.
        await Linking.openURL(res.data.checkoutUrl);
        Alert.alert('Approve the payment', 'Confirm the prompt on your phone, then pull down to refresh your balance.');
      } else {
        Alert.alert('Top-up successful', `GH₵${num.toFixed(2)} was added to your wallet.`);
      }
      loadWallet();
    } catch (err: any) {
      Alert.alert('Top-up failed', err?.response?.data?.error ?? 'Check your connection and try again.');
    } finally {
      setTopupLoading(false);
    }
  };

  const handleTopup = () => {
    const phone = normalizeGhanaPhone(momoNumber);
    if (!phone) { Alert.alert('Check your number', 'Enter a valid Ghana MoMo number.'); return; }
    const num = parseFloat(amount);
    if (isNaN(num) || num < 1) { Alert.alert('Check the amount', 'The minimum top-up is GH₵1.'); return; }
    const p = MOMO_PROVIDERS.find((x) => x.id === provider)!;
    Alert.alert('Confirm top-up', `GH₵${num.toFixed(2)} from ${p.name} ${phone}`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Top up', onPress: () => doTopup(phone, num) },
    ]);
  };

  const balanceCard = (
    <View style={styles.balance}>
      <View style={styles.glow} />
      <Row justify="space-between">
        <Txt variant="overline" color={colors.onDarkMuted}>MABS balance</Txt>
        <LogoMark size={28} />
      </Row>
      <Txt variant="display" color={colors.onDark} style={styles.amount}>
        <Txt variant="h2" color={colors.gold}>GH₵ </Txt>
        {balance.toFixed(2)}
      </Txt>
      <Row gap={space.xs} style={{ marginTop: space.lg }}>
        <Button title={momo ? 'Top up' : 'Top up soon'} icon="plus" size="md" full={false} disabled={!momo} onPress={() => setTopupOpen(true)} style={{ flex: 1 }} />
        <Button title="History" icon="clock" variant="light" size="md" full={false} onPress={() => navigation.navigate('RideHistory')} style={{ flex: 1 }} />
      </Row>
    </View>
  );

  const txList = transactions.length ? (
    <ListGroup>
      {transactions.map((tx) => (
        <ListItem
          key={tx.id}
          leading={<IconTile icon={tx.amount > 0 ? 'arrow-down-left' : tx.icon} tone={tx.amount > 0 ? 'success' : 'neutral'} size={38} />}
          title={tx.desc}
          subtitle={tx.date}
          right={
            <Txt variant="bodyStrong" color={tx.amount > 0 ? colors.success : colors.ink}>
              {tx.amount > 0 ? '+' : '−'}GH₵{Math.abs(tx.amount).toFixed(2)}
            </Txt>
          }
        />
      ))}
    </ListGroup>
  ) : (
    <EmptyState icon="wallet" title="No transactions yet"
      message={momo ? 'Top up with Mobile Money to pay for rides in one tap.' : 'Pay your driver in cash for now. Mobile Money top-ups are coming soon.'} />
  );

  const methods = (
    <View style={{ gap: space.xs }}>
      <RadioRow icon="wallet" title="MABS Wallet" subtitle={`GH₵${balance.toFixed(2)} available`} selected={payMethod === 'wallet'} onPress={() => setPayMethod('wallet')} />
      {momo ? (
        <RadioRow icon="phone" title="Mobile Money" subtitle="Pay at the end of each trip" selected={payMethod === 'momo'} onPress={() => setPayMethod('momo')} />
      ) : null}
      <RadioRow icon="cash" title="Cash" subtitle="Pay your driver directly" selected={payMethod === 'cash'} onPress={() => setPayMethod('cash')} />
    </View>
  );

  return (
    <Screen
      tabBarSpace
      width={isTablet ? 'wide' : 'content'}
      header={<AppBar title="Wallet" large />}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await loadWallet(); setRefreshing(false); }} tintColor={colors.gold} />}>
      {isTablet ? (
        <Row align="flex-start" gap={space.xl}>
          <View style={{ width: 380 }}>
            {balanceCard}
            <SectionHeader title="Default payment" />
            {methods}
          </View>
          <View style={{ flex: 1 }}>
            <SectionHeader title="Recent activity" style={{ marginTop: 0 }} />
            {txList}
          </View>
        </Row>
      ) : (
        <>
          {balanceCard}
          <SectionHeader title="Default payment" />
          {methods}
          <SectionHeader title="Recent activity" />
          {txList}
        </>
      )}

      <Modal visible={topupOpen && momo} transparent animationType="fade" onRequestClose={() => setTopupOpen(false)}>
        <Pressable style={styles.overlay} onPress={() => setTopupOpen(false)}>
          <Pressable style={styles.sheet}>
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <Row justify="space-between" style={{ marginBottom: space.lg }}>
                <Txt variant="h2">Top up wallet</Txt>
                <IconButton icon="close" variant="soft" size={36} onPress={() => setTopupOpen(false)} accessibilityLabel="Close" />
              </Row>

              <Txt variant="smallStrong" color={colors.inkSoft} style={{ marginBottom: space.xs }}>Network</Txt>
              <View style={{ gap: space.xs }}>
                {MOMO_PROVIDERS.map((p) => (
                  <Pressable key={p.id} onPress={() => setProvider(p.id)} style={[styles.provider, provider === p.id && styles.providerActive]}>
                    <ProviderMark p={p} />
                    <Txt variant="bodyStrong" style={{ flex: 1 }}>{p.name}</Txt>
                    <View style={[styles.radio, provider === p.id && { borderColor: colors.gold }]}>
                      {provider === p.id ? <View style={styles.radioDot} /> : null}
                    </View>
                  </Pressable>
                ))}
              </View>

              <TextField
                label="MoMo number"
                placeholder="24 123 4567"
                keyboardType="phone-pad"
                value={momoNumber}
                onChangeText={setMomoNumber}
                style={{ marginTop: space.lg }}
                prefix={<Row gap={6}><GhanaFlag width={20} /><Txt variant="bodyStrong">+233</Txt></Row>}
              />
              <TextField
                label="Amount"
                placeholder="0.00"
                keyboardType="decimal-pad"
                value={amount}
                onChangeText={setAmount}
                style={{ marginTop: space.md }}
                prefix={<Txt variant="bodyStrong">GH₵</Txt>}
              />
              <Row gap={space.xs} style={{ marginTop: space.sm, flexWrap: 'wrap' }}>
                {['20', '50', '100', '200'].map((a) => (
                  <Chip key={a} label={`GH₵${a}`} selected={amount === a} onPress={() => setAmount(a)} />
                ))}
              </Row>

              <Button title={amount ? `Top up GH₵${amount}` : 'Top up'} onPress={handleTopup} loading={topupLoading}
                disabled={!momoNumber || !amount} style={{ marginTop: space.xl }} />
              <Txt variant="caption" align="center" style={{ marginTop: space.sm }}>
                You'll get a prompt on your phone to approve the payment.
              </Txt>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  balance: { backgroundColor: colors.espresso, borderRadius: radius.xl, padding: space.xl, overflow: 'hidden', ...shadow.md },
  glow: { position: 'absolute', width: 260, height: 260, borderRadius: 130, right: -90, top: -120, backgroundColor: "rgba(212,160,23,0.09)" },
  amount: { marginTop: space.sm, fontSize: 40, lineHeight: 46 },
  overlay: { flex: 1, backgroundColor: 'rgba(28,20,16,0.45)', justifyContent: 'flex-end', alignItems: 'center' },
  sheet: {
    width: '100%', maxWidth: 520, maxHeight: '92%', backgroundColor: colors.canvas, padding: space.xl,
    borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, ...shadow.lg,
  },
  provider: {
    flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.sm, paddingRight: space.md,
    borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface,
  },
  providerActive: { borderColor: colors.gold, backgroundColor: colors.goldSoft },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 11, height: 11, borderRadius: 6, backgroundColor: colors.gold },
});
