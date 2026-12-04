import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleProp, View, ViewStyle } from 'react-native';
import { colors, radius } from './theme';

/** True when the person asked their phone for reduced motion. */
let reduceMotion = false;
AccessibilityInfo.isReduceMotionEnabled?.().then((v) => { reduceMotion = !!v; }).catch(() => {});

/**
 * Fades and lifts its children in. Give siblings increasing `index` values for
 * a short stagger (each step 45 ms), so a screen settles in rather than
 * appearing all at once.
 */
export function FadeIn({ children, index = 0, distance = 10, style }: {
  children: React.ReactNode; index?: number; distance?: number; style?: StyleProp<ViewStyle>;
}) {
  const v = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  useEffect(() => {
    if (reduceMotion) return;
    Animated.timing(v, {
      toValue: 1, duration: 320, delay: 60 + index * 45, easing: Easing.out(Easing.cubic), useNativeDriver: true,
    }).start();
  }, []);
  return (
    <Animated.View style={[style, {
      opacity: v,
      transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) }],
    }]}>
      {children}
    </Animated.View>
  );
}

/** A soft, shimmering placeholder block shown while content loads. */
export function Skeleton({ width = '100%', height = 14, round, style }: {
  width?: number | `${number}%`; height?: number; round?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduceMotion) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(v, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, []);
  return (
    <Animated.View style={[{
      width, height, borderRadius: round ? height / 2 : radius.sm, backgroundColor: colors.surfaceAlt,
      opacity: v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.55] }),
    }, style]} />
  );
}

/** Placeholder for a list row (icon + two lines), e.g. trips or notifications loading. */
export function SkeletonRow() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
      <Skeleton width={44} height={44} style={{ borderRadius: 14 }} />
      <View style={{ flex: 1, gap: 8 }}>
        <Skeleton width="60%" height={13} />
        <Skeleton width="38%" height={11} />
      </View>
      <Skeleton width={48} height={13} />
    </View>
  );
}
