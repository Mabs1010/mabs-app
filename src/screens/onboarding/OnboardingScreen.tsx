import React, { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  FlatList, Dimensions,
} from 'react-native';
import { COLORS } from '../../utils/constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

const SLIDES = [
  {
    id: '1',
    icon: '🚗',
    title: 'Ghana\'s Fastest Ride Service',
    subtitle: 'Book a saloon, SUV, pickup or minivan anywhere across Ghana in seconds.',
    bg: COLORS.secondary,
  },
  {
    id: '2',
    icon: '🗺️',
    title: 'Intercity & Long Distance',
    subtitle: 'Need a car for days? Hire a vehicle from Accra to Kumasi, Tamale and beyond.',
    bg: '#5C2A00',
  },
  {
    id: '3',
    icon: '💳',
    title: 'Pay with MoMo',
    subtitle: 'MTN MoMo, Vodafone Cash, AirtelTigo Money or cash. Your choice, always.',
    bg: '#2A1000',
  },
  {
    id: '4',
    icon: '🛡️',
    title: 'Safe & Verified',
    subtitle: 'All drivers are verified with Ghana Card or Voter\'s ID. Ride with confidence.',
    bg: COLORS.secondary,
  },
];

export default function OnboardingScreen({ navigation }: any) {
  const [current, setCurrent] = useState(0);
  const listRef = useRef<FlatList>(null);

  const handleNext = () => {
    if (current < SLIDES.length - 1) {
      listRef.current?.scrollToIndex({ index: current + 1 });
      setCurrent(current + 1);
    } else {
      handleDone();
    }
  };

  const handleDone = async () => {
    await AsyncStorage.setItem('onboarded', 'true');
    navigation.replace('Welcome');
  };

  const renderSlide = ({ item }: any) => (
    <View style={[styles.slide, { backgroundColor: item.bg }]}>
      <Text style={styles.icon}>{item.icon}</Text>
      <Text style={styles.title}>{item.title}</Text>
      <Text style={styles.subtitle}>{item.subtitle}</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        ref={listRef}
        data={SLIDES}
        renderItem={renderSlide}
        keyExtractor={(i) => i.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => {
          const idx = Math.round(e.nativeEvent.contentOffset.x / width);
          setCurrent(idx);
        }}
      />

      {/* Dots */}
      <View style={styles.dotsRow}>
        {SLIDES.map((_, i) => (
          <View key={i} style={[styles.dot, i === current && styles.dotActive]} />
        ))}
      </View>

      {/* Buttons */}
      <View style={styles.btnRow}>
        <TouchableOpacity onPress={handleDone}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.nextBtn} onPress={handleNext}>
          <Text style={styles.nextBtnText}>
            {current === SLIDES.length - 1 ? 'Get Started' : 'Next →'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.secondary },
  slide: {
    width,
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  icon: { fontSize: 80, marginBottom: 32 },
  title: {
    fontSize: 28, fontWeight: '900', color: COLORS.white,
    textAlign: 'center', marginBottom: 16, lineHeight: 36,
  },
  subtitle: {
    fontSize: 16, color: 'rgba(255,255,255,0.75)',
    textAlign: 'center', lineHeight: 26,
  },
  dotsRow: {
    flexDirection: 'row', justifyContent: 'center',
    gap: 8, paddingVertical: 24,
  },
  dot: {
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  dotActive: {
    backgroundColor: COLORS.primary, width: 24,
  },
  btnRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingHorizontal: 32, paddingBottom: 48,
  },
  skipText: { color: 'rgba(255,255,255,0.6)', fontSize: 15 },
  nextBtn: {
    backgroundColor: COLORS.primary, borderRadius: 14,
    paddingVertical: 14, paddingHorizontal: 32,
  },
  nextBtnText: { color: COLORS.white, fontWeight: '800', fontSize: 15 },
});
