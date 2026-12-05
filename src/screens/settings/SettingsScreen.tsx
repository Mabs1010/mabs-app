import React, { useEffect } from 'react';
import { Switch, View } from 'react-native';
import { useSettingsStore } from '../../store/settingsStore';
import { useT } from '../../i18n';
import {
  Alert, AppBar, colors, GhanaFlag, IconName, ListGroup, ListItem, Row, Screen, SectionHeader, Segmented, space, Txt,
} from '../../ui';

const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'tw', label: 'Twi' },
  { value: 'pidgin', label: 'Pidgin' },
];

const SUPPORT: { icon: IconName; label: string; doc?: 'terms' | 'privacy' }[] = [
  { icon: 'chat', label: 'Help and FAQ' },
  { icon: 'support', label: 'Contact support' },
  { icon: 'star', label: 'Rate MABS' },
  { icon: 'lock', label: 'Privacy policy', doc: 'privacy' },
  { icon: 'file', label: 'Terms of service', doc: 'terms' },
];

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Switch
      value={value}
      onValueChange={onChange}
      trackColor={{ true: colors.gold, false: colors.borderStrong }}
      thumbColor={colors.white}
      {...({ activeThumbColor: colors.white } as any)}
    />
  );
}

export default function SettingsScreen({ navigation }: any) {
  const {
    language, notifications, locationAlways, offlineMode,
    setLanguage, setNotifications, setLocationAlways, setOfflineMode, loadSettings,
  } = useSettingsStore();

  useEffect(() => { loadSettings(); }, []);
  const t = useT();

  return (
    <Screen header={<AppBar title="Settings" onBack={() => navigation.goBack()} />}>
      <SectionHeader title={t('settings.language')} style={{ marginTop: space.xs }} />
      <Segmented options={LANGUAGES} value={language} onChange={(v) => setLanguage(v as 'en' | 'tw' | 'pidgin')} />
      <Txt variant="caption" style={{ marginTop: space.xs }}>{t('settings.langNote')}</Txt>

      <SectionHeader title="Preferences" />
      <ListGroup>
        <ListItem icon="bell" title="Push notifications" subtitle="Trip updates, payments and offers"
          right={<Toggle value={notifications} onChange={setNotifications} />} />
        <ListItem icon="locate" title="Background location" subtitle="Keep sharing location during trips"
          right={<Toggle value={locationAlways} onChange={setLocationAlways} />} />
        <ListItem icon="refresh" title="Data saver" subtitle="Cache data for low-network areas"
          right={<Toggle value={offlineMode} onChange={setOfflineMode} />} />
      </ListGroup>

      <SectionHeader title="Support" />
      <ListGroup>
        {SUPPORT.map((s) => (
          <ListItem key={s.label} icon={s.icon} title={s.label} onPress={() => (s.doc ? navigation.navigate('Legal', { doc: s.doc }) : Alert.alert(s.label, 'Coming soon.'))} />
        ))}
      </ListGroup>

      <View style={{ alignItems: 'center', marginTop: space.xl, gap: space.xs }}>
        <Row gap={6}>
          <Txt variant="caption">Made in Ghana</Txt>
          <GhanaFlag width={16} />
        </Row>
        <Txt variant="caption">MABS v1.0.0</Txt>
      </View>
    </Screen>
  );
}
