import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AppNavigator from './src/navigation/AppNavigator';
import { useAuthStore } from './src/store/authStore';
import { useLoyaltyStore } from './src/store/loyaltyStore';
import { COLORS } from './src/utils/constants';

function AppContent() {
  const { isLoading, restoreSession } = useAuthStore();
  const { loadPoints } = useLoyaltyStore();
  const [onboarded, setOnboarded] = useState<boolean | null>(null);

  useEffect(() => {
    const init = async () => {
      // Safety timeout — never get stuck loading
      const timeout = setTimeout(() => {
        useAuthStore.setState({ isLoading: false });
      }, 3000);

      await Promise.all([
        restoreSession(),
        loadPoints(),
        AsyncStorage.getItem('onboarded').then((val) => setOnboarded(!!val)),
      ]);

      clearTimeout(timeout);
    };
    init();
  }, []);

  if (isLoading || onboarded === null) {
    return (
      <View style={styles.splash}>
        <Text style={styles.logo}>MABS</Text>
        <Text style={styles.tagline}>Ghana's Fastest Ride Service</Text>
        <ActivityIndicator color={COLORS.primary} style={{ marginTop: 40 }} size="large" />
      </View>
    );
  }

  return <AppNavigator initialOnboarded={onboarded} />;
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <AppContent />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1, backgroundColor: COLORS.secondary,
    justifyContent: 'center', alignItems: 'center',
  },
  logo: { fontSize: 72, fontWeight: '900', color: COLORS.primary, letterSpacing: 6 },
  tagline: { fontSize: 16, color: 'rgba(255,255,255,0.7)', marginTop: 8 },
});
