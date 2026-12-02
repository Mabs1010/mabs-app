import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuthStore } from '../store/authStore';
import { DEV_TOKEN } from '../utils/devMode';

// Set EXPO_PUBLIC_API_URL in mabs-app/.env (e.g. http://192.168.1.20:3000/api)
// instead of editing this file whenever your PC's Wi-Fi IP changes.
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ??
  (__DEV__ ? 'http://10.232.59.80:3000/api' : 'https://api.mabsgh.com/api');

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach token to every request
api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally — token expired
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    // Token expired/invalid: clear the session in the store too, so the
    // navigator actually switches back to the login screens. (Previously only
    // AsyncStorage was cleared and the UI stayed "logged in" with no token.)
    // The dev-only skip-login token is exempt so demo mode keeps working.
    if (err.response?.status === 401 && useAuthStore.getState().token !== DEV_TOKEN) {
      await useAuthStore.getState().logout();
    }
    return Promise.reject(err);
  }
);

// ── Auth ────────────────────────────────────────────────────
export const sendOTP = (phone: string) =>
  api.post('/auth/send-otp', { phone });

export const verifyOTP = (phone: string, otp: string) =>
  api.post('/auth/verify-otp', { phone, otp });

// registrationToken comes from /auth/verify-otp for a new phone number and
// proves the phone was verified before the account is created.
export const registerUser = (data: {
  name: string; phone: string; email?: string;
  idType: string; idNumber: string; registrationToken: string;
}) => api.post('/auth/register', data);

export const updatePushToken = (pushToken: string) =>
  api.put('/auth/push-token', { pushToken });

// ── Rides ───────────────────────────────────────────────────
export const getNearbyDrivers = (lat: number, lng: number, vehicleType: string) =>
  api.get('/rides/nearby-drivers', { params: { lat, lng, vehicleType } });

export const getEstimate = (
  pickupLat: number, pickupLng: number,
  destLat: number, destLng: number,
  vehicleType: string,
) => api.get('/rides/estimate', { params: { pickupLat, pickupLng, destLat, destLng, vehicleType } });

export const requestRide = (data: {
  pickupLat: number; pickupLng: number; pickupAddress: string;
  destLat: number; destLng: number; destAddress: string;
  vehicleType: string; paymentMethod?: string;
  stops?: { address: string }[]; promoCode?: string;
}) => api.post('/rides/request', data);

export const cancelRide = (rideId: string, reason?: string) =>
  api.post(`/rides/${rideId}/cancel`, { reason });

export const getRideHistory = () =>
  api.get('/rides/history');

export const rateRide = (rideId: string, rating: number, comment?: string) =>
  api.post(`/rides/${rideId}/rate`, { rating, comment });

// ── Hire Bookings ───────────────────────────────────────────
export const createHireBooking = (data: {
  vehicleType: string; tripMode: string;
  pickupAddress: string; pickupLat?: number; pickupLng?: number;
  destinationAddress: string; destLat?: number; destLng?: number;
  startDate: string; startTime: string; days: number;
  passengers: number; notes?: string;
  estimatedKm?: number; estimatedPrice?: number;
  promoCode?: string; paymentMethod?: string;
}) => api.post('/bookings/hire', data);

export const getHireBookings = () =>
  api.get('/bookings/hire');

export const cancelHireBooking = (id: string) =>
  api.post(`/bookings/hire/${id}/cancel`);

export const validatePromo = (code: string) =>
  api.get('/bookings/validate-promo', { params: { code } });

// ── Payments ────────────────────────────────────────────────
export const topUpWallet = (amount: number, phone: string, provider: string) =>
  api.post('/payments/topup', { amount, phone, provider });

export const getWallet = () =>
  api.get('/payments/wallet');

export default api;
