import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import Svg, { Polygon, Rect } from 'react-native-svg';
import { colors } from './theme';
import { Txt } from './primitives';

/** Geometric "M" on a 64×64 grid; also used to rasterise the favicon/app icon. */
export const LOGO_M_POINTS = '14,46 14,18 22,18 32,31 42,18 50,18 50,46 43,46 43,30 32,43.5 21,30 21,46';

export function LogoMark({ size = 40, inverted, style }: { size?: number; inverted?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={style}>
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Rect x="0" y="0" width="64" height="64" rx="18" fill={inverted ? colors.espresso : colors.gold} />
        <Polygon points={LOGO_M_POINTS} fill={inverted ? colors.gold : colors.espresso} />
      </Svg>
    </View>
  );
}

export function Logo({ size = 36, dark }: { size?: number; dark?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <LogoMark size={size} />
      <Txt variant="h2" color={dark ? colors.onDark : colors.ink} style={{ letterSpacing: 3, fontSize: size * 0.6 }}>MABS</Txt>
    </View>
  );
}
