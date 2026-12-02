import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { registerRootComponent } from 'expo';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AppNavigator from './src/navigation/AppNavigator';
import { useAuthStore } from './src/store/authStore';
import { useLoyaltyStore } from './src/store/loyaltyStore';
import { useSettingsStore } from './src/store/settingsStore';
import {
  useFonts, PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { colors, DialogHost, fonts } from './src/ui';

function AppContent() {
  const { isLoading, restoreSession } = useAuthStore();
  const { loadPoints } = useLoyaltyStore();
  const [onboarded, setOnboarded] = useState<boolean | null>(null);
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold,
  });
  // Fall back to system fonts rather than block the app if fonts fail to load
  const fontsReady = fontsLoaded || !!fontError;

  useEffect(() => {
    const init = async () => {
      // Safety timeout — never get stuck loading
      // (also resolve `onboarded`, otherwise the splash stayed up forever when
      // AsyncStorage failed or was slow — the timeout only cleared isLoading)
      const timeout = setTimeout(() => {
        useAuthStore.setState({ isLoading: false });
        setOnboarded((v) => (v === null ? false : v));
      }, 3000);

      await Promise.allSettled([
        restoreSession(),
        loadPoints(),
        useSettingsStore.getState().loadSettings(), // was only loaded when Settings was opened
        AsyncStorage.getItem('onboarded')
          .then((val) => setOnboarded(!!val))
          .catch(() => setOnboarded(false)),
      ]);

      clearTimeout(timeout);
    };
    init();
  }, []);

  if (isLoading || onboarded === null || !fontsReady) {
    return (
      <View style={styles.splash}>
        <View style={styles.mark}><Text style={styles.markText}>M</Text></View>
        <Text style={[styles.logo, fontsLoaded && { fontFamily: fonts.extrabold }]}>MABS</Text>
        <ActivityIndicator color={colors.gold} style={{ marginTop: 32 }} />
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
        <DialogHost />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

registerRootComponent(App);

const styles = StyleSheet.create({
  splash: { flex: 1, backgroundColor: colors.espresso, justifyContent: 'center', alignItems: 'center' },
  mark: {
    width: 72, height: 72, borderRadius: 22, backgroundColor: colors.gold,
    alignItems: 'center', justifyContent: 'center', marginBottom: 16,
  },
  markText: { fontSize: 40, fontWeight: '900', color: colors.espresso },
  logo: { fontSize: 28, fontWeight: '800', color: colors.onDark, letterSpacing: 6 },
});
