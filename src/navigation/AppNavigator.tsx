import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuthStore } from '../store/authStore';
import { COLORS } from '../utils/constants';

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

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

function TabIcon({ emoji, label, focused }: { emoji: string; label: string; focused: boolean }) {
  return (
    <View style={tabStyles.iconWrap}>
      <Text style={tabStyles.emoji}>{emoji}</Text>
      <Text style={[tabStyles.label, focused && tabStyles.labelActive]}>{label}</Text>
    </View>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: tabStyles.bar,
        tabBarShowLabel: false,
      }}>
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ tabBarIcon: ({ focused }) => <TabIcon emoji="🏠" label="Home" focused={focused} /> }}
      />
      <Tab.Screen
        name="RideHistory"
        component={RideHistoryScreen}
        options={{ tabBarIcon: ({ focused }) => <TabIcon emoji="🕐" label="Trips" focused={focused} /> }}
      />
      <Tab.Screen
        name="Wallet"
        component={WalletScreen}
        options={{ tabBarIcon: ({ focused }) => <TabIcon emoji="💳" label="Wallet" focused={focused} /> }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ tabBarIcon: ({ focused }) => <TabIcon emoji="👤" label="Profile" focused={focused} /> }}
      />
    </Tab.Navigator>
  );
}

function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Onboarding" component={OnboardingScreen} />
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="OTP" component={OTPScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen name="DriverRegister" component={DriverRegisterScreen} />
    </Stack.Navigator>
  );
}

function MainStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen name="BookRide" component={BookRideScreen} />
      <Stack.Screen name="MultiStop" component={MultiStopScreen} />
      <Stack.Screen name="AvailableCars" component={AvailableCarsScreen} />
      <Stack.Screen name="DriverHome" component={DriverHomeScreen} />
      <Stack.Screen name="DriverEarnings" component={DriverEarningsScreen} />
      <Stack.Screen name="DriverTrip" component={DriverTripScreen} />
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
    </Stack.Navigator>
  );
}

export default function AppNavigator({ initialOnboarded = true }: { initialOnboarded?: boolean }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return (
    <NavigationContainer>
      {isAuthenticated ? <MainStack /> : (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          {!initialOnboarded && <Stack.Screen name="Onboarding" component={OnboardingScreen} />}
          <Stack.Screen name="Welcome" component={WelcomeScreen} />
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="OTP" component={OTPScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
          <Stack.Screen name="DriverRegister" component={DriverRegisterScreen} />
        </Stack.Navigator>
      )}
    </NavigationContainer>
  );
}

const tabStyles = StyleSheet.create({
  bar: {
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray,
    height: 64,
    paddingBottom: 8,
    paddingTop: 6,
    elevation: 10,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  iconWrap: { alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 22 },
  label: { fontSize: 10, color: COLORS.textLight, marginTop: 2, fontWeight: '600' },
  labelActive: { color: COLORS.primary },
});
