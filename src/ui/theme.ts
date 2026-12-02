import { Platform, TextStyle, ViewStyle } from 'react-native';

/**
 * MABS design tokens.
 *
 * Brand stays gold + espresso, tuned for readability: gold is a FILL colour
 * (buttons, highlights) with dark text on it; text that needs to read as "gold"
 * uses goldText, which passes WCAG AA on white. The old #D4A017-on-white text
 * and white-on-gold buttons were ~2.2:1 contrast.
 */
export const colors = {
  // brand
  gold: '#D4A017',
  goldPressed: '#BF8F12',
  goldText: '#8A6200',
  goldSoft: '#FBF3DC',
  goldBorder: '#F0DFA8',
  espresso: '#24140A',
  espressoSoft: '#3A2416',
  espressoLine: 'rgba(255,255,255,0.10)',

  // neutrals (warm)
  ink: '#1C1410',
  inkSoft: '#5B4A3E',
  muted: '#8C7B6E',
  placeholder: '#A89A8E',
  border: '#ECE4D8',
  borderStrong: '#DCD0BF',
  canvas: '#FAF7F2',
  surface: '#FFFFFF',
  surfaceAlt: '#F4EFE7',
  white: '#FFFFFF',
  onDark: '#FFFFFF',
  onDarkSoft: 'rgba(255,255,255,0.68)',
  onDarkMuted: 'rgba(255,255,255,0.45)',

  // status
  success: '#16865A',
  successSoft: '#E6F5EE',
  danger: '#D2372C',
  dangerSoft: '#FDECEA',
  warning: '#C46A06',
  warningSoft: '#FFF2E0',
  info: '#2563EB',
  infoSoft: '#EAF1FE',
  star: '#F5B301',
};

export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
};

export const space = { xxs: 4, xs: 8, sm: 12, md: 16, lg: 20, xl: 24, xxl: 32, xxxl: 48 };

export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 };

const t = (fontFamily: string, fontSize: number, lineHeight: number, extra: TextStyle = {}): TextStyle => ({
  fontFamily, fontSize, lineHeight, color: colors.ink, ...extra,
});

export const type = {
  display: t(fonts.extrabold, 34, 40, { letterSpacing: -0.8 }),
  h1: t(fonts.extrabold, 26, 32, { letterSpacing: -0.5 }),
  h2: t(fonts.bold, 20, 26, { letterSpacing: -0.3 }),
  h3: t(fonts.bold, 16, 22, { letterSpacing: -0.1 }),
  body: t(fonts.medium, 15, 22),
  bodyStrong: t(fonts.semibold, 15, 22),
  small: t(fonts.medium, 13, 18, { color: colors.inkSoft }),
  smallStrong: t(fonts.semibold, 13, 18),
  caption: t(fonts.semibold, 12, 16, { color: colors.muted }),
  overline: t(fonts.bold, 11, 14, { color: colors.muted, letterSpacing: 1.1, textTransform: 'uppercase' }),
  button: t(fonts.bold, 15, 20),
  numeric: t(fonts.extrabold, 28, 34, { letterSpacing: -0.6 }),
} satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof type;

const webShadow = (css: string): ViewStyle => ({ boxShadow: css } as ViewStyle);

export const shadow = {
  sm: Platform.select<ViewStyle>({
    web: webShadow('0 1px 2px rgba(36,20,10,0.06), 0 1px 1px rgba(36,20,10,0.04)'),
    default: { shadowColor: '#24140A', shadowOpacity: 0.06, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  })!,
  md: Platform.select<ViewStyle>({
    web: webShadow('0 6px 20px rgba(36,20,10,0.08), 0 2px 6px rgba(36,20,10,0.05)'),
    default: { shadowColor: '#24140A', shadowOpacity: 0.08, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 4 },
  })!,
  lg: Platform.select<ViewStyle>({
    web: webShadow('0 18px 48px rgba(36,20,10,0.16), 0 4px 12px rgba(36,20,10,0.08)'),
    default: { shadowColor: '#24140A', shadowOpacity: 0.16, shadowRadius: 28, shadowOffset: { width: 0, height: 14 }, elevation: 10 },
  })!,
  gold: Platform.select<ViewStyle>({
    web: webShadow('0 8px 24px rgba(212,160,23,0.35)'),
    default: { shadowColor: '#D4A017', shadowOpacity: 0.35, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
  })!,
};

/** Content column widths for tablet/desktop so screens don't stretch edge to edge. */
export const layout = { narrow: 480, content: 640, wide: 1120, tabletBreakpoint: 768, desktopBreakpoint: 1024 };
