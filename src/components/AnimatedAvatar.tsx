import React, { useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { getAvatarColors, getInitials } from '../utils/mockData';

interface Props {
  name: string;
  /** Profile photo URI; falls back to coloured initials when absent */
  photoUri?: string;
  size?: number;
  fontSize?: number;
  style?: ViewStyle;
  /** Show a pulsing ring around the avatar */
  pulse?: boolean;
  /** Ring colour; defaults to avatar bg colour */
  ringColor?: string;
}

export default function AnimatedAvatar({
  name, photoUri, size = 44, fontSize, style,
  pulse = false, ringColor,
}: Props) {
  // Guard: API data can have a missing name, which used to crash on name.length.
  const safeName = name || '?';
  const [bg, fg] = getAvatarColors(safeName);
  const initials = getInitials(safeName);
  const fs = fontSize ?? Math.round(size * 0.38);

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const opacityAnim = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    if (!pulse) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(scaleAnim, { toValue: 1.3, duration: 800, useNativeDriver: true }),
          Animated.timing(opacityAnim, { toValue: 0, duration: 800, useNativeDriver: true }),
        ]),
        Animated.parallel([
          Animated.timing(scaleAnim, { toValue: 1, duration: 0, useNativeDriver: true }),
          Animated.timing(opacityAnim, { toValue: 0.6, duration: 0, useNativeDriver: true }),
        ]),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <View style={[{ width: size, height: size }, style]}>
      {pulse && (
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.ring,
            {
              borderRadius: size / 2,
              borderColor: ringColor ?? bg,
              transform: [{ scale: scaleAnim }],
              opacity: opacityAnim,
            },
          ]}
        />
      )}
      <View
        style={[
          styles.circle,
          { width: size, height: size, borderRadius: size / 2, backgroundColor: bg },
        ]}>
        {photoUri
          ? <Image source={{ uri: photoUri }} style={{ width: size, height: size }} />
          : <Text style={[styles.initials, { fontSize: fs, color: fg }]}>{initials}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },
  initials: { fontWeight: '800', letterSpacing: 0.5 },
  ring: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    borderWidth: 3,
  },
});
