import React, { useRef, useState } from 'react';
import { FlatList, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Button, colors, Icon, IconName, Logo, radius, space, Txt } from '../../ui';

const SLIDES: { id: string; icon: IconName; kicker: string; title: string; subtitle: string }[] = [
  {
    id: '1', icon: 'car', kicker: 'Rides',
    title: 'Get anywhere in Ghana, fast',
    subtitle: 'Book a saloon, SUV, pickup or minivan in seconds, with fares shown before you ride.',
  },
  {
    id: '2', icon: 'route', kicker: 'Intercity hire',
    title: 'Long trips, handled',
    subtitle: 'Hire a vehicle for a day or a week, from Accra to Kumasi, Tamale and beyond.',
  },
  {
    id: '3', icon: 'phone', kicker: 'Payments',
    title: 'Pay the way you like',
    subtitle: 'MTN MoMo, Telecel Cash, AirtelTigo Money, your MABS wallet or cash.',
  },
  {
    id: '4', icon: 'shield-check', kicker: 'Safety',
    title: 'Verified drivers only',
    subtitle: 'Every driver is checked with a Ghana Card or Voter ID. SOS is one tap away.',
  },
];

export default function OnboardingScreen({ navigation }: any) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [current, setCurrent] = useState(0);
  const listRef = useRef<FlatList>(null);
  const last = current === SLIDES.length - 1;

  const goTo = (i: number) => {
    listRef.current?.scrollToIndex({ index: i, animated: true });
    setCurrent(i);
  };

  const handleDone = async () => {
    await AsyncStorage.setItem('onboarded', 'true').catch(() => {});
    navigation.replace('Welcome');
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.top}>
        <Logo size={30} dark />
        {!last ? (
          <Button title="Skip" variant="light" size="sm" full={false} onPress={handleDone} />
        ) : null}
      </View>

      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(i) => i.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
        onMomentumScrollEnd={(e) => setCurrent(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            <View style={styles.slideInner}>
              <View style={styles.art}>
                <View style={[styles.ring, styles.ringOuter]} />
                <View style={[styles.ring, styles.ringInner]} />
                <View style={styles.artCore}>
                  <Icon name={item.icon} size={44} color={colors.espresso} strokeWidth={2.2} />
                </View>
              </View>
              <Txt variant="overline" color={colors.gold} align="center">{item.kicker}</Txt>
              <Txt variant="display" color={colors.onDark} align="center" style={styles.title}>{item.title}</Txt>
              <Txt variant="body" color={colors.onDarkSoft} align="center" style={styles.subtitle}>{item.subtitle}</Txt>
            </View>
          </View>
        )}
      />

      <View style={[styles.bottom, { paddingBottom: insets.bottom + space.xl }]}>
        <View style={styles.dots}>
          {SLIDES.map((s, i) => (
            <View key={s.id} style={[styles.dot, i === current && styles.dotActive]} />
          ))}
        </View>
        <Button
          title={last ? 'Get started' : 'Continue'}
          iconRight="forward"
          onPress={last ? handleDone : () => goTo(current + 1)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.espresso },
  top: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: space.xl, paddingVertical: space.md, width: '100%', maxWidth: 560, alignSelf: 'center', minHeight: 68,
  },
  slide: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xl },
  slideInner: { width: '100%', maxWidth: 440, alignItems: 'center' },
  art: { width: 220, height: 220, alignItems: 'center', justifyContent: 'center', marginBottom: space.xxl },
  ring: { position: 'absolute', borderRadius: 999, borderWidth: 1 },
  ringOuter: { width: 220, height: 220, borderColor: 'rgba(212,160,23,0.14)', backgroundColor: 'rgba(212,160,23,0.04)' },
  ringInner: { width: 156, height: 156, borderColor: 'rgba(212,160,23,0.28)', backgroundColor: 'rgba(212,160,23,0.07)' },
  artCore: {
    width: 96, height: 96, borderRadius: 32, backgroundColor: colors.gold,
    alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-6deg' }],
  },
  title: { marginTop: space.sm },
  subtitle: { marginTop: space.md, maxWidth: 380 },
  bottom: { width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: space.xl, gap: space.xl },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.22)' },
  dotActive: { width: 28, backgroundColor: colors.gold },
});
