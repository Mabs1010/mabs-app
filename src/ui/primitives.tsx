import React from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, PressableStateCallbackType,
  RefreshControlProps, ScrollView, StyleProp, StyleSheet, Text, TextInput, TextInputProps,
  TextStyle, useWindowDimensions, View, ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, layout, radius, shadow, space, type, TypeVariant } from './theme';
import { Icon, IconName } from './Icon';

type PressState = PressableStateCallbackType & { hovered?: boolean };

// ── Responsive ──────────────────────────────────────────────────────────────
export function useResponsive() {
  const { width, height } = useWindowDimensions();
  return {
    width,
    height,
    isTablet: width >= layout.tabletBreakpoint,
    isDesktop: width >= layout.desktopBreakpoint,
  };
}

// ── Text ────────────────────────────────────────────────────────────────────
export function Txt({
  variant = 'body', color, align, style, children, numberOfLines, selectable,
}: {
  variant?: TypeVariant; color?: string; align?: TextStyle['textAlign'];
  style?: StyleProp<TextStyle>; children?: React.ReactNode; numberOfLines?: number; selectable?: boolean;
}) {
  return (
    <Text
      style={[type[variant], color ? { color } : null, align ? { textAlign: align } : null, style]}
      numberOfLines={numberOfLines}
      selectable={selectable}>
      {children}
    </Text>
  );
}

// ── Screen ──────────────────────────────────────────────────────────────────
interface ScreenProps {
  children: React.ReactNode;
  /** Rendered above the scroll area (usually <AppBar/>). */
  header?: React.ReactNode;
  /** Sticky bottom area (primary CTA). */
  footer?: React.ReactNode;
  scroll?: boolean;
  width?: 'narrow' | 'content' | 'wide' | 'full';
  background?: string;
  padded?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  refreshControl?: React.ReactElement<RefreshControlProps>;
  /** Leave room for the floating tab dock. */
  tabBarSpace?: boolean;
  safeTop?: boolean;
}

export function Screen({
  children, header, footer, scroll = true, width = 'content', background = colors.canvas,
  padded = true, contentStyle, refreshControl, tabBarSpace, safeTop = true,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const maxWidth = width === 'full' ? undefined : layout[width];
  const column: ViewStyle = { width: '100%', maxWidth, alignSelf: 'center' };
  const pad = padded ? space.lg : 0;
  const bottomPad = (tabBarSpace ? 108 : footer ? space.lg : space.xxl) + (footer ? 0 : insets.bottom);

  const body = scroll ? (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={[{ paddingHorizontal: pad, paddingBottom: bottomPad, paddingTop: space.xs }, column, contentStyle]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={refreshControl}>
      {children}
    </ScrollView>
  ) : (
    <View style={[{ flex: 1, paddingHorizontal: pad, paddingBottom: tabBarSpace ? 96 : 0 }, column, contentStyle]}>{children}</View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: background, paddingTop: safeTop ? insets.top : 0 }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {header ? <View style={column}>{header}</View> : null}
        {body}
        {footer ? (
          <View style={styles.footerWrap}>
            <View style={[column, { paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: space.sm + insets.bottom }]}>
              {footer}
            </View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}

// ── App bar ─────────────────────────────────────────────────────────────────
export function AppBar({
  title, subtitle, onBack, right, dark, large,
}: {
  title?: string; subtitle?: string; onBack?: () => void; right?: React.ReactNode; dark?: boolean; large?: boolean;
}) {
  const fg = dark ? colors.onDark : colors.ink;
  return (
    <View style={[styles.appBar, large && { paddingBottom: space.xs }]}>
      {onBack ? (
        <IconButton icon="back" onPress={onBack} variant={dark ? 'dark' : 'surface'} accessibilityLabel="Go back" />
      ) : null}
      <View style={{ flex: 1, marginLeft: onBack ? space.sm : 0 }}>
        {title ? <Txt variant={large ? 'h1' : 'h3'} color={fg} numberOfLines={1}>{title}</Txt> : null}
        {subtitle ? <Txt variant="small" color={dark ? colors.onDarkSoft : colors.inkSoft} numberOfLines={1}>{subtitle}</Txt> : null}
      </View>
      {right}
    </View>
  );
}

// ── Icon button ─────────────────────────────────────────────────────────────
export function IconButton({
  icon, onPress, variant = 'surface', size = 44, badge, accessibilityLabel, color, disabled,
}: {
  icon: IconName; onPress?: () => void; variant?: 'surface' | 'ghost' | 'dark' | 'gold' | 'soft';
  size?: number; badge?: boolean; accessibilityLabel?: string; color?: string; disabled?: boolean;
}) {
  const bg = {
    surface: colors.surface, ghost: 'transparent', dark: 'rgba(255,255,255,0.10)', gold: colors.gold, soft: colors.surfaceAlt,
  }[variant];
  const fg = color ?? (variant === 'dark' ? colors.onDark : colors.ink);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? icon}
      hitSlop={6}
      style={(s: PressState) => [
        {
          width: size, height: size, borderRadius: size / 2, backgroundColor: bg,
          alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.4 : 1,
        },
        variant === 'surface' && { borderWidth: 1, borderColor: colors.border },
        variant === 'surface' && shadow.sm,
        (s.pressed || s.hovered) && { transform: [{ scale: 0.96 }], opacity: 0.85 },
      ]}>
      <Icon name={icon} size={Math.round(size * 0.45)} color={fg} />
      {badge ? <View style={styles.dotBadge} /> : null}
    </Pressable>
  );
}

// ── Button ──────────────────────────────────────────────────────────────────
type ButtonVariant = 'primary' | 'dark' | 'secondary' | 'ghost' | 'ghostDark' | 'danger' | 'light';

export function Button({
  title, onPress, variant = 'primary', size = 'lg', icon, iconRight, loading, disabled, full = true, style,
}: {
  title: string; onPress?: () => void; variant?: ButtonVariant; size?: 'sm' | 'md' | 'lg';
  icon?: IconName; iconRight?: IconName; loading?: boolean; disabled?: boolean; full?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const v = BUTTON[variant];
  const h = size === 'lg' ? 54 : size === 'md' ? 46 : 36;
  const fs = size === 'sm' ? 13 : 15;
  const off = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      style={(s: PressState) => [
        styles.btn,
        { height: h, backgroundColor: v.bg, borderColor: v.border, paddingHorizontal: size === 'sm' ? space.sm : space.lg },
        full ? { alignSelf: 'stretch' } : { alignSelf: 'flex-start' },
        variant === 'primary' && !off && shadow.gold,
        s.hovered && !off && { backgroundColor: v.hover },
        s.pressed && !off && { transform: [{ scale: 0.985 }], backgroundColor: v.hover },
        off && { opacity: 0.45 },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={v.fg} />
      ) : (
        <>
          {icon ? <Icon name={icon} size={fs + 3} color={v.fg} /> : null}
          <Text style={[type.button, { color: v.fg, fontSize: fs }]} numberOfLines={1}>{title}</Text>
          {iconRight ? <Icon name={iconRight} size={fs + 3} color={v.fg} /> : null}
        </>
      )}
    </Pressable>
  );
}

const BUTTON: Record<ButtonVariant, { bg: string; fg: string; border: string; hover: string }> = {
  primary: { bg: colors.gold, fg: colors.espresso, border: colors.gold, hover: colors.goldPressed },
  dark: { bg: colors.espresso, fg: colors.onDark, border: colors.espresso, hover: colors.espressoSoft },
  secondary: { bg: colors.surface, fg: colors.ink, border: colors.borderStrong, hover: colors.surfaceAlt },
  ghost: { bg: 'transparent', fg: colors.goldText, border: 'transparent', hover: colors.goldSoft },
  ghostDark: { bg: 'transparent', fg: colors.gold, border: 'transparent', hover: 'rgba(212,160,23,0.10)' },
  danger: { bg: colors.danger, fg: colors.white, border: colors.danger, hover: '#B82D23' },
  light: { bg: 'rgba(255,255,255,0.10)', fg: colors.onDark, border: 'rgba(255,255,255,0.22)', hover: 'rgba(255,255,255,0.16)' },
};

// ── Card ────────────────────────────────────────────────────────────────────
export function Card({
  children, style, onPress, variant = 'default', padded = true,
}: {
  children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void;
  variant?: 'default' | 'tinted' | 'dark' | 'outline' | 'flat'; padded?: boolean;
}) {
  const base: ViewStyle[] = [
    styles.card,
    padded ? { padding: space.lg } : { overflow: 'hidden' },
    variant === 'default' ? shadow.sm : {},
    variant === 'tinted' ? { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder } : {},
    variant === 'dark' ? { backgroundColor: colors.espresso, borderColor: colors.espresso } : {},
    variant === 'outline' ? { backgroundColor: 'transparent' } : {},
    variant === 'flat' ? { backgroundColor: colors.surfaceAlt, borderColor: colors.surfaceAlt } : {},
  ];
  if (!onPress) return <View style={[...base, style]}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={(s: PressState) => [...base, (s.hovered || s.pressed) && { borderColor: colors.borderStrong }, s.pressed && { transform: [{ scale: 0.99 }] }, style]}>
      {children}
    </Pressable>
  );
}

// ── Icon tile ───────────────────────────────────────────────────────────────
export type Tone = 'gold' | 'neutral' | 'success' | 'danger' | 'info' | 'warning' | 'dark';

const TONES: Record<Tone, { bg: string; fg: string }> = {
  gold: { bg: colors.goldSoft, fg: colors.goldText },
  neutral: { bg: colors.surfaceAlt, fg: colors.inkSoft },
  success: { bg: colors.successSoft, fg: colors.success },
  danger: { bg: colors.dangerSoft, fg: colors.danger },
  info: { bg: colors.infoSoft, fg: colors.info },
  warning: { bg: colors.warningSoft, fg: colors.warning },
  dark: { bg: colors.espresso, fg: colors.gold },
};

export function IconTile({ icon, tone = 'gold', size = 44, round }: { icon: IconName; tone?: Tone; size?: number; round?: boolean }) {
  const t = TONES[tone];
  return (
    <View style={{
      width: size, height: size, borderRadius: round ? size / 2 : Math.round(size * 0.32),
      backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center',
    }}>
      <Icon name={icon} size={Math.round(size * 0.48)} color={t.fg} />
    </View>
  );
}

// ── List ────────────────────────────────────────────────────────────────────
export function ListGroup({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={[styles.card, shadow.sm, { paddingVertical: space.xxs }, style]}>
      {items.map((child, i) => (
        <View key={i}>
          {i > 0 ? <View style={styles.hairline} /> : null}
          {child}
        </View>
      ))}
    </View>
  );
}

export function ListItem({
  icon, tone = 'neutral', title, subtitle, right, onPress, chevron = !!onPress, destructive, leading,
}: {
  icon?: IconName; tone?: Tone; title: string; subtitle?: string; right?: React.ReactNode;
  onPress?: () => void; chevron?: boolean; destructive?: boolean; leading?: React.ReactNode;
}) {
  const content = (
    <>
      {leading ?? (icon ? <IconTile icon={icon} tone={destructive ? 'danger' : tone} size={38} /> : null)}
      <View style={{ flex: 1 }}>
        <Txt variant="bodyStrong" color={destructive ? colors.danger : colors.ink} numberOfLines={1}>{title}</Txt>
        {subtitle ? <Txt variant="small" numberOfLines={2}>{subtitle}</Txt> : null}
      </View>
      {right}
      {chevron ? <Icon name="chevron" size={18} color={colors.placeholder} /> : null}
    </>
  );
  if (!onPress) return <View style={styles.listItem}>{content}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={(s: PressState) => [styles.listItem, (s.hovered || s.pressed) && { backgroundColor: colors.surfaceAlt }]}>
      {content}
    </Pressable>
  );
}

// ── Section header ──────────────────────────────────────────────────────────
export function SectionHeader({ title, action, onAction, style }: { title: string; action?: string; onAction?: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.sectionHeader, style]}>
      <Txt variant="h3">{title}</Txt>
      {action ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Txt variant="smallStrong" color={colors.goldText}>{action}</Txt>
        </Pressable>
      ) : null}
    </View>
  );
}

// ── Text field ──────────────────────────────────────────────────────────────
export function TextField({
  label, error, hint, prefix, right, style, inputStyle, ...input
}: TextInputProps & {
  label?: string; error?: string; hint?: string; prefix?: React.ReactNode; right?: React.ReactNode;
  style?: StyleProp<ViewStyle>; inputStyle?: StyleProp<TextStyle>;
}) {
  const [focused, setFocused] = React.useState(false);
  return (
    <View style={[{ gap: 6 }, style]}>
      {label ? <Txt variant="smallStrong" color={colors.inkSoft}>{label}</Txt> : null}
      <View style={[
        styles.field,
        input.multiline && { height: undefined, minHeight: 96, alignItems: 'flex-start', paddingVertical: space.sm },
        focused && styles.fieldFocused,
        !!error && { borderColor: colors.danger },
      ]}>
        {prefix ? <View style={styles.fieldPrefix}>{prefix}</View> : null}
        <TextInput
          placeholderTextColor={colors.placeholder}
          {...input}
          onFocus={(e) => { setFocused(true); input.onFocus?.(e); }}
          onBlur={(e) => { setFocused(false); input.onBlur?.(e); }}
          style={[styles.fieldInput, input.multiline && { textAlignVertical: 'top' }, inputStyle]}
        />
        {right}
      </View>
      {error ? <Txt variant="caption" color={colors.danger}>{error}</Txt>
        : hint ? <Txt variant="caption">{hint}</Txt> : null}
    </View>
  );
}

// ── Chip ────────────────────────────────────────────────────────────────────
export function Chip({ label, selected, onPress, icon, style }: {
  label: string; selected?: boolean; onPress?: () => void; icon?: IconName; style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={(s: PressState) => [
        styles.chip,
        selected && styles.chipActive,
        !selected && s.hovered && { borderColor: colors.borderStrong },
        style,
      ]}>
      {icon ? <Icon name={icon} size={15} color={selected ? colors.espresso : colors.inkSoft} /> : null}
      <Txt variant="smallStrong" color={selected ? colors.espresso : colors.inkSoft}>{label}</Txt>
    </Pressable>
  );
}

// ── Segmented control ───────────────────────────────────────────────────────
export function Segmented<T extends string>({ options, value, onChange }: {
  options: { value: T; label: string }[]; value: T; onChange: (v: T) => void;
}) {
  return (
    <View style={styles.segmented}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[styles.segment, active && styles.segmentActive]}>
            <Txt variant="smallStrong" color={active ? colors.ink : colors.muted}>{o.label}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

// ── Badge ───────────────────────────────────────────────────────────────────
export function Badge({ label, tone = 'neutral', icon }: { label: string; tone?: Tone; icon?: IconName }) {
  const t = TONES[tone];
  return (
    <View style={[styles.badge, { backgroundColor: t.bg }]}>
      {icon ? <Icon name={icon} size={12} color={t.fg} strokeWidth={2.5} /> : null}
      <Text style={[type.caption, { color: t.fg }]}>{label}</Text>
    </View>
  );
}

// ── Radio row ───────────────────────────────────────────────────────────────
export function RadioRow({ icon, leading, title, subtitle, selected, onPress }: {
  icon?: IconName; leading?: React.ReactNode; title: string; subtitle?: string; selected: boolean; onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={(s: PressState) => [styles.radioRow, selected && styles.radioRowActive, !selected && s.hovered && { borderColor: colors.borderStrong }]}>
      {leading ?? (icon ? <IconTile icon={icon} tone={selected ? 'gold' : 'neutral'} size={38} /> : null)}
      <View style={{ flex: 1 }}>
        <Txt variant="bodyStrong">{title}</Txt>
        {subtitle ? <Txt variant="small">{subtitle}</Txt> : null}
      </View>
      <View style={[styles.radio, selected && styles.radioOn]}>
        {selected ? <View style={styles.radioDot} /> : null}
      </View>
    </Pressable>
  );
}

// ── Misc ────────────────────────────────────────────────────────────────────
export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.hairline, { marginLeft: 0 }, style]} />;
}

export function Row({ children, gap = space.sm, style, align = 'center', justify }: {
  children: React.ReactNode; gap?: number; style?: StyleProp<ViewStyle>;
  align?: ViewStyle['alignItems']; justify?: ViewStyle['justifyContent'];
}) {
  return <View style={[{ flexDirection: 'row', alignItems: align, justifyContent: justify, gap }, style]}>{children}</View>;
}

export function KeyValue({ label, value, strong, valueColor }: { label: string; value: string; strong?: boolean; valueColor?: string }) {
  return (
    <Row justify="space-between" style={{ paddingVertical: 6 }}>
      <Txt variant={strong ? 'bodyStrong' : 'small'} color={strong ? colors.ink : colors.inkSoft}>{label}</Txt>
      <Txt variant={strong ? 'h3' : 'smallStrong'} color={valueColor} style={{ flexShrink: 1, textAlign: 'right' }}>{value}</Txt>
    </Row>
  );
}

export function EmptyState({ icon, title, message, action, onAction }: {
  icon: IconName; title: string; message?: string; action?: string; onAction?: () => void;
}) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: space.xxxl, paddingHorizontal: space.xl, gap: space.sm }}>
      <IconTile icon={icon} tone="gold" size={64} round />
      <Txt variant="h3" align="center" style={{ marginTop: space.xs }}>{title}</Txt>
      {message ? <Txt variant="small" align="center" style={{ maxWidth: 320 }}>{message}</Txt> : null}
      {action ? <Button title={action} onPress={onAction} full={false} size="md" style={{ marginTop: space.sm }} /> : null}
    </View>
  );
}

export function Stat({ label, value, icon, tone = 'gold', dark }: { label: string; value: string; icon?: IconName; tone?: Tone; dark?: boolean }) {
  return (
    <View style={[styles.stat, dark && { backgroundColor: 'rgba(255,255,255,0.06)', borderColor: colors.espressoLine }]}>
      {icon ? <IconTile icon={icon} tone={tone} size={32} /> : null}
      <Txt variant={value.length > 5 ? 'h3' : 'h2'} color={dark ? colors.onDark : colors.ink} numberOfLines={1} style={value.length > 5 ? { lineHeight: 26 } : undefined}>{value}</Txt>
      <Txt variant="caption" color={dark ? colors.onDarkSoft : colors.muted} numberOfLines={1}>{label}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  appBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: space.md, minHeight: 64 },
  footerWrap: { borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface },
  dotBadge: { position: 'absolute', top: 10, right: 11, width: 9, height: 9, borderRadius: 5, backgroundColor: colors.danger, borderWidth: 2, borderColor: colors.surface },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs, borderRadius: radius.md, borderWidth: 1 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  hairline: { height: StyleSheet.hairlineWidth, backgroundColor: colors.borderStrong, marginLeft: space.lg + 38 + space.sm },
  listItem: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg, paddingVertical: space.sm, minHeight: 60 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.xl, marginBottom: space.sm },
  field: {
    flexDirection: 'row', alignItems: 'center', height: 52, borderRadius: radius.md, borderWidth: 1.5,
    borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: space.md, gap: space.xs,
  },
  fieldFocused: { borderColor: colors.gold, backgroundColor: colors.surface },
  fieldPrefix: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingRight: space.sm, marginRight: 2, borderRightWidth: 1, borderRightColor: colors.border, alignSelf: 'stretch' },
  fieldInput: { flex: 1, fontFamily: fonts.medium, fontSize: 15, color: colors.ink, paddingVertical: 0, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}) },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 36,
    borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface,
  },
  chipActive: { backgroundColor: colors.gold, borderColor: colors.gold },
  segmented: { flexDirection: 'row', backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: 4 },
  segment: { flex: 1, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm },
  segmentActive: { backgroundColor: colors.surface, ...shadow.sm },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.pill, alignSelf: 'flex-start' },
  radioRow: {
    flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.sm, paddingRight: space.md,
    borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface,
  },
  radioRowActive: { borderColor: colors.gold, backgroundColor: colors.goldSoft },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderColor: colors.gold },
  radioDot: { width: 11, height: 11, borderRadius: 6, backgroundColor: colors.gold },
  stat: { flex: 1, gap: 4, padding: space.md, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
});
