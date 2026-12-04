import React, { useEffect, useState } from 'react';
import { Linking, View } from 'react-native';
import { adminAuthSetup, adminAuthStatus, adminAuthVerify, setAdminToken } from '../services/api';
import { joinAdmins } from '../services/socket';
import { Alert, Button, Card, colors, Icon, IconTile, radius, space, TextField, Txt } from '../ui';

/**
 * Second step before the admin tools open: a 6-digit code from an
 * authenticator app (Google Authenticator, Microsoft Authenticator, Authy…).
 * The first time, the admin links the app to their account here.
 */
export default function AdminGate({ onUnlocked }: { onUnlocked: () => void }) {
  const [enrolled, setEnrolled] = useState<boolean | null>(null);
  const [setup, setSetup] = useState<{ secret: string; otpauthUrl: string } | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    adminAuthStatus()
      .then((r) => setEnrolled(!!r.data?.enrolled))
      .catch((err) => setError(err?.response?.data?.error ?? "Couldn't reach the server. Check your connection."));
  }, []);

  const startSetup = async () => {
    setBusy(true); setError('');
    try {
      const r = await adminAuthSetup();
      setSetup(r.data);
    } catch (err: any) {
      setError(err?.response?.data?.error ?? 'Please try again.');
    } finally { setBusy(false); }
  };

  const verify = async () => {
    if (!/^\d{6}$/.test(code)) { setError('Enter the 6-digit code from your authenticator app'); return; }
    setBusy(true); setError('');
    try {
      const r = await adminAuthVerify(code);
      setAdminToken(r.data.adminToken, r.data.expiresIn);
      joinAdmins(r.data.adminToken);
      onUnlocked();
    } catch (err: any) {
      setError(err?.response?.data?.error ?? 'Please try again.');
      setCode('');
    } finally { setBusy(false); }
  };

  const needsSetup = enrolled === false && !setup;
  const grouped = setup?.secret.replace(/(.{4})/g, '$1 ').trim();

  return (
    <View style={{ maxWidth: 480, width: '100%', alignSelf: 'center', gap: space.md }}>
      <Card style={{ gap: space.md }}>
        <IconTile icon="shield" tone="gold" size={48} />
        <View style={{ gap: 4 }}>
          <Txt variant="h2">Two-step sign-in</Txt>
          <Txt variant="small">
            {needsSetup || setup
              ? 'Admin tools need a second check, so a stolen SIM card is not enough to get in. Link an authenticator app once and use its code each time.'
              : 'Enter the 6-digit code from your authenticator app.'}
          </Txt>
        </View>

        {enrolled === null && !error ? <Txt variant="caption">Checking…</Txt> : null}

        {needsSetup ? (
          <>
            <Txt variant="small">1. Install Google Authenticator or Microsoft Authenticator on your phone.</Txt>
            <Button title="Set up now" onPress={startSetup} loading={busy} />
          </>
        ) : null}

        {setup ? (
          <View style={{ gap: space.sm }}>
            <Txt variant="small">2. Add MABS Admin to the app:</Txt>
            <Button title="Open in authenticator app" variant="dark" onPress={() => Linking.openURL(setup.otpauthUrl).catch(() => Alert.alert('No authenticator app found', 'Type the key below into the app instead.'))} />
            <Txt variant="caption">or type this key into the app (time-based):</Txt>
            <View style={{ backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: space.md }}>
              <Txt variant="bodyStrong" selectable style={{ letterSpacing: 1.5 }}>{grouped}</Txt>
            </View>
            <Txt variant="small">3. Enter the code it shows:</Txt>
          </View>
        ) : null}

        {enrolled || setup ? (
          <>
            <TextField
              placeholder="123456"
              value={code}
              onChangeText={(v) => { setCode(v.replace(/\D/g, '').slice(0, 6)); setError(''); }}
              keyboardType="number-pad"
              maxLength={6}
              prefix={<Icon name="lock" size={18} color={colors.muted} />}
            />
            <Button title="Verify" onPress={verify} loading={busy} disabled={code.length !== 6} />
          </>
        ) : null}

        {error ? <Txt variant="small" color={colors.danger}>{error}</Txt> : null}
      </Card>
      <Txt variant="caption" align="center">Lost the phone with your authenticator app? Ask the database owner to reset your two-step sign-in.</Txt>
    </View>
  );
}
