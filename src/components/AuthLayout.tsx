import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, Icon, IconButton, IconName, Logo, radius, space, Txt, useResponsive } from '../ui';

const POINTS: { icon: IconName; title: string; text: string }[] = [
  { icon: 'shield-check', title: 'Verified drivers', text: 'Every driver is ID-checked before their first trip.' },
  { icon: 'card', title: 'Upfront fares', text: 'See the price before you book. No surprises.' },
  { icon: 'phone', title: 'MoMo ready', text: 'Pay with Mobile Money, wallet or cash.' },
];

/**
 * Shared frame for the sign-in flow. Phones get a single column; on desktop the
 * form sits beside a brand panel instead of stretching across the window.
 */
export default function AuthLayout({
  title, subtitle, onBack, children, footer, step,
}: {
  title: string; subtitle?: React.ReactNode; onBack?: () => void;
  children: React.ReactNode; footer?: React.ReactNode; step?: string;
}) {
  const insets = useSafeAreaInsets();
  const { isDesktop } = useResponsive();

  const form = (
    <ScrollView
      contentContainerStyle={[styles.formScroll, { paddingTop: insets.top + space.sm, paddingBottom: insets.bottom + space.xl, justifyContent: isDesktop ? 'center' : 'flex-start' }]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      <View style={styles.formColumn}>
        <View style={styles.topRow}>
          {onBack ? <IconButton icon="back" onPress={onBack} accessibilityLabel="Go back" /> : <View />}
          {step ? <Txt variant="caption">{step}</Txt> : null}
        </View>
        <View style={{ marginTop: space.xl, gap: space.xs }}>
          <Txt variant="h1">{title}</Txt>
          {subtitle ? (typeof subtitle === 'string' ? <Txt variant="body" color={colors.inkSoft}>{subtitle}</Txt> : subtitle) : null}
        </View>
        <View style={{ marginTop: space.xl, gap: space.lg }}>{children}</View>
        {footer ? <View style={{ marginTop: space.xl }}>{footer}</View> : null}
      </View>
    </ScrollView>
  );

  return (
    <View style={styles.root}>
      {isDesktop ? (
        <View style={[styles.brand, { paddingTop: insets.top + space.xxl }]}>
          <View style={styles.brandGlow} />
          <Logo size={36} dark />
          <View style={{ gap: space.md, maxWidth: 420 }}>
            <Txt variant="display" color={colors.onDark}>
              Your ride across Ghana starts <Txt variant="display" color={colors.gold}>here.</Txt>
            </Txt>
            <View style={{ gap: space.lg, marginTop: space.xl }}>
              {POINTS.map((p) => (
                <View key={p.title} style={styles.point}>
                  <View style={styles.pointIcon}><Icon name={p.icon} size={18} color={colors.gold} /></View>
                  <View style={{ flex: 1 }}>
                    <Txt variant="bodyStrong" color={colors.onDark}>{p.title}</Txt>
                    <Txt variant="small" color={colors.onDarkSoft}>{p.text}</Txt>
                  </View>
                </View>
              ))}
            </View>
          </View>
          <Txt variant="caption" color={colors.onDarkMuted}>© MABS Transportation Services</Txt>
        </View>
      ) : null}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {form}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, flexDirection: 'row', backgroundColor: colors.canvas },
  brand: {
    width: '42%', maxWidth: 560, backgroundColor: colors.espresso, padding: space.xxxl,
    justifyContent: 'space-between', overflow: 'hidden',
  },
  brandGlow: { position: 'absolute', width: 600, height: 600, borderRadius: 300, right: -300, top: -200, backgroundColor: 'rgba(212,160,23,0.06)' },
  point: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
  pointIcon: {
    width: 40, height: 40, borderRadius: radius.sm, backgroundColor: 'rgba(212,160,23,0.12)',
    alignItems: 'center', justifyContent: 'center',
  },
  formScroll: { flexGrow: 1, paddingHorizontal: space.xl },
  formColumn: { width: '100%', maxWidth: 420, alignSelf: 'center' },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
});
