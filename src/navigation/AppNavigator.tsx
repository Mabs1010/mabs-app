import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator, BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '../store/authStore';
import { useSocketSession } from '../services/socket';
import { usePushRegistration } from '../services/notificationService';
import { navigationRef } from './navigationRef';
import { useSettingsStore } from '../store/settingsStore';
import { TKey, useT } from '../i18n';
import { colors, fonts, radius, shadow, Icon, IconName } from '../ui';

// Auth
import WelcomeScreen from '../screens/auth/WelcomeScreen';
import LoginScreen from '../screens/auth/LoginScreen';
import OTPScreen from '../screens/auth/OTPScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';

// Main tabs
import HomeScreen from '../screens/home/HomeScreen';
import RideHistoryScreen from '../screens/history/RideHistoryScreen';
import WalletScreen from '../screens/wallet/WalletScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';

// Stack screens
import BookRideScreen from '../screens/booking/BookRideScreen';
import MultiStopScreen from '../screens/booking/MultiStopScreen';
import AvailableCarsScreen from '../screens/cars/AvailableCarsScreen';
import DriverHomeScreen from '../screens/driver/DriverHomeScreen';
import DriverEarningsScreen from '../screens/driver/DriverEarningsScreen';
import DriverTripScreen from '../screens/driver/DriverTripScreen';
import DriverRegisterScreen from '../screens/driver/DriverRegisterScreen';
import NotificationsScreen from '../screens/notifications/NotificationsScreen';
import LoyaltyScreen from '../screens/loyalty/LoyaltyScreen';
import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import OnboardingScreen from '../screens/onboarding/OnboardingScreen';
import ScheduleRideScreen from '../screens/booking/ScheduleRideScreen';
import HireScreen from '../screens/booking/HireScreen';
import HireConfirmScreen from '../screens/booking/HireConfirmScreen';
import HireSuccessScreen from '../screens/booking/HireSuccessScreen';
import RideTrackingScreen from '../screens/ride/RideTrackingScreen';
import RatingScreen from '../screens/rating/RatingScreen';
import ChatScreen from '../screens/chat/ChatScreen';
import SOSScreen from '../screens/safety/SOSScreen';
import ReferralScreen from '../screens/referral/ReferralScreen';
import SettingsScreen from '../screens/settings/SettingsScreen';
import LegalScreen from '../screens/settings/LegalScreen';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

const TABS: Record<string, { label: TKey; icon: IconName }> = {
  Home: { label: 'tab.home', icon: 'home' },
  RideHistory: { label: 'tab.trips', icon: 'clock' },
  Wallet: { label: 'tab.wallet', icon: 'wallet' },
  Profile: { label: 'tab.account', icon: 'user' },
  // driver app
  DriverHome: { label: 'tab.drive', icon: 'car' },
  DriverEarnings: { label: 'tab.earnings', icon: 'money' },
};

/** Floating dock — same look on phones and centred (not stretched) on desktop. */
function Dock({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const t = useT();
  return (
    <View pointerEvents="box-none" style={[dock.wrap, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={dock.bar}>
        {state.routes.map((route, i) => {
          const focused = state.index === i;
          const tab = TABS[route.name];
          const onPress = () => {
            const e = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !e.defaultPrevented) navigation.navigate(route.name);
          };
          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={t(tab.label)}
              style={[dock.item, focused && dock.itemActive]}>
              <Icon name={tab.icon} size={20} color={focused ? colors.espresso : colors.onDarkSoft} strokeWidth={focused ? 2.4 : 2} />
              {focused ? <Text style={dock.label}>{t(tab.label)}</Text> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <Dock {...props} />}
      screenOptions={{ headerShown: false }}
      sceneContainerStyle={{ backgroundColor: colors.canvas }}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="RideHistory" component={RideHistoryScreen} />
      <Tab.Screen name="Wallet" component={WalletScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

// flex: 1 keeps web cards viewport-high so ScrollViews scroll and sticky footers stay visible
const stackOptions = { headerShown: false, cardStyle: { flex: 1, backgroundColor: colors.canvas } };

const navTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: colors.canvas, primary: colors.gold, text: colors.ink, border: colors.border, card: colors.surface },
};

const TITLES: Record<string, string> = {
  RideHistory: 'Trips', BookRide: 'Book a ride', MultiStop: 'Multi-stop', AvailableCars: 'Available cars',
  DriverHome: 'Driver', DriverEarnings: 'Earnings', DriverTrip: 'Trip', ScheduleRide: 'Schedule',
  Hire: 'Hire a vehicle', Legal: 'Terms and privacy', HireConfirm: 'Confirm hire', HireSuccess: 'Booking confirmed',
  RideTracking: 'Your ride', SOS: 'Safety', AdminDashboard: 'Admin', DriverRegister: 'Drive with MABS',
  OTP: 'Verify', Profile: 'Account', MainTabs: 'Home', DriverTabs: 'Drive',
};

function AuthStack({ showOnboarding }: { showOnboarding: boolean }) {
  return (
    <Stack.Navigator screenOptions={stackOptions}>
      {showOnboarding && <Stack.Screen name="Onboarding" component={OnboardingScreen} />}
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="OTP" component={OTPScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen name="DriverRegister" component={DriverRegisterScreen} />
    </Stack.Navigator>
  );
}

/** Driver app: its own tabs, no rider booking screens. */
function DriverTabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <Dock {...props} />}
      screenOptions={{ headerShown: false }}
      sceneContainerStyle={{ backgroundColor: colors.canvas }}>
      <Tab.Screen name="DriverHome" component={DriverHomeScreen} />
      <Tab.Screen name="DriverEarnings" component={DriverEarningsScreen} />
      <Tab.Screen name="RideHistory" component={RideHistoryScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

function DriverStack() {
  return (
    <Stack.Navigator screenOptions={stackOptions}>
      <Stack.Screen name="DriverTabs" component={DriverTabs} />
      <Stack.Screen name="DriverTrip" component={DriverTripScreen} />
      <Stack.Screen name="Chat" component={ChatScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="SOS" component={SOSScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="Legal" component={LegalScreen} />
    </Stack.Navigator>
  );
}

function MainStack() {
  return (
    <Stack.Navigator screenOptions={stackOptions}>
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen name="BookRide" component={BookRideScreen} />
      <Stack.Screen name="MultiStop" component={MultiStopScreen} />
      <Stack.Screen name="AvailableCars" component={AvailableCarsScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="Loyalty" component={LoyaltyScreen} />
      <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} />
      <Stack.Screen name="ScheduleRide" component={ScheduleRideScreen} />
      <Stack.Screen name="Hire" component={HireScreen} />
      <Stack.Screen name="HireConfirm" component={HireConfirmScreen} />
      <Stack.Screen name="HireSuccess" component={HireSuccessScreen} />
      <Stack.Screen name="RideTracking" component={RideTrackingScreen} />
      <Stack.Screen name="Rating" component={RatingScreen} />
      <Stack.Screen name="Chat" component={ChatScreen} />
      <Stack.Screen name="SOS" component={SOSScreen} />
      <Stack.Screen name="Referral" component={ReferralScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="Legal" component={LegalScreen} />
    </Stack.Navigator>
  );
}

export default function AppNavigator({ initialOnboarded = true }: { initialOnboarded?: boolean }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isDriver = useAuthStore((s) => s.user?.role === 'driver');
  useSocketSession(); // one live connection while signed in with a real account
  useEffect(() => { useSettingsStore.getState().loadSettings(); }, []); // language etc.
  usePushRegistration(); // device push token ↔ server, and notification taps
  return (
    <NavigationContainer
      ref={navigationRef}
      theme={navTheme}
      documentTitle={{ formatter: (_o, route) => (route?.name ? `${TITLES[route.name] ?? route.name} · MABS` : 'MABS') }}>
      {!isAuthenticated ? <AuthStack showOnboarding={!initialOnboarded} /> : isDriver ? <DriverStack /> : <MainStack />}
    </NavigationContainer>
  );
}

const dock = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', paddingHorizontal: 16 },
  bar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4,
    width: '100%', maxWidth: 420, padding: 6, borderRadius: radius.pill,
    backgroundColor: colors.espresso, ...shadow.lg,
  },
  item: { flex: 1, height: 48, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  itemActive: { flex: 1.6, backgroundColor: colors.gold },
  label: { fontFamily: fonts.bold, fontSize: 13, color: colors.espresso },
});
