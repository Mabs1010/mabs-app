import axios from 'axios';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { useAuthStore } from '../store/authStore';
import { DEMO_MODE, DEV_TOKEN } from '../utils/devMode';
import { getToken } from './tokenStore';

/**
 * Where the API lives. Set EXPO_PUBLIC_API_URL (EAS environment variables for
 * builds, mabs-app/.env locally).
 *
 * In development, "auto" as the host means "the computer running Expo": the
 * phone uses the address it loaded the app from, the web preview uses the
 * page's own host. So a changed Wi-Fi address no longer breaks the app.
 *   EXPO_PUBLIC_API_URL=http://auto:3000/api
 */
const devHost = () => {
  if (Platform.OS === 'web' && typeof window !== 'undefined') return window.location.hostname;
  const uri: string | undefined = Constants.expoConfig?.hostUri ?? (Constants as any).expoGoConfig?.debuggerHost;
  return uri ? uri.split(':')[0] : 'localhost';
};
const RAW_API_URL = process.env.EXPO_PUBLIC_API_URL ?? (__DEV__ ? 'http://auto:3000/api' : 'https://api.mabsgh.com/api');
export const API_BASE_URL = RAW_API_URL.replace('://auto', `://${devHost()}`);
// Installed builds only ever talk to the server over HTTPS, so sign-in codes,
// tokens, locations and payments can't be read or changed on the way.
// (app.config.js also refuses to build with a non-HTTPS address.)
const INSECURE_API = !__DEV__ && !DEMO_MODE && !API_BASE_URL.startsWith('https://');

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// ── Admin two-step sign-in ──
// The admin token (from the authenticator-app code) is kept in memory only:
// it is gone when the app closes, and it is tied to the account that got it.
let adminSession: { token: string; userId: string; expires: number } | null = null;
export const setAdminToken = (token: string, expiresInSec: number) => {
  const userId = useAuthStore.getState().user?.id ?? '';
  adminSession = { token, userId, expires: Date.now() + expiresInSec * 1000 - 60_000 };
};
export const getAdminToken = () => {
  const s = adminSession;
  if (!s || s.expires < Date.now() || s.userId !== useAuthStore.getState().user?.id) return null;
  return s.token;
};
export const clearAdminToken = () => { adminSession = null; };

// Attach token to every request
api.interceptors.request.use(async (config) => {
  // Demo build: no server. Fail at once like "offline", so each screen uses its sample data.
  if (DEMO_MODE) throw Object.assign(new Error('Demo mode: offline'), { config });
  if (INSECURE_API) throw new Error('Refusing to send data over an insecure (non-HTTPS) connection');
  const token = await getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  const admin = config.url?.startsWith('/admin/') ? getAdminToken() : null;
  if (admin) config.headers['X-Admin-Token'] = admin;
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
    // Admin two-step sign-in errors are about the authenticator code, not the
    // session, so they never sign the person out.
    const adminStep = err.config?.url?.startsWith('/admin-auth/') || err.response?.data?.code === 'ADMIN_2FA_REQUIRED';
    if (err.response?.status === 401 && !adminStep && useAuthStore.getState().token !== DEV_TOKEN) {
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
  idType: string; idNumber: string; registrationToken: string; referralCode?: string;
}) => api.post('/auth/register', data);

export const getMe = () => api.get('/auth/me');

export const updateProfile = (data: { name?: string; email?: string }) => api.put('/auth/profile', data);

export const savePlace = (label: 'home' | 'work', place: { address: string; lat: number; lng: number } | null) =>
  api.put('/auth/places', { label, place });

export const driverSendOTP = (phone: string) => api.post('/auth/driver/send-otp', { phone });

export const driverVerifyOTP = (phone: string, otp: string) => api.post('/auth/driver/verify-otp', { phone, otp });

export const registerDriver = (data: {
  name: string; phone: string; email?: string; idType: string; idNumber: string;
  licenseNumber: string; registrationToken: string;
  vehicle: { vehicleType: string; make: string; model: string; year: number; color: string; plateNumber: string };
}) => api.post('/auth/driver/register', data);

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
  /** ISO time for a scheduled ride (30 min – 7 days ahead) */
  scheduledFor?: string;
}) => api.post('/rides/request', data);

export const getScheduledRides = () => api.get('/rides/scheduled');

export const getRide = (rideId: string) =>
  api.get(`/rides/${rideId}`);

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
  termsAccepted: true;
}) => api.post('/bookings/hire', data);

export const getHireBookings = () =>
  api.get('/bookings/hire');

/** Within 24 h of pickup the server answers 409 CANCEL_FEE with the fee until acceptFee is sent. */
export const cancelHireBooking = (id: string, acceptFee = false) =>
  api.post(`/bookings/hire/${id}/cancel`, acceptFee ? { acceptFee: true } : {});

/** Terms of service / privacy policy text (public). */
export const getLegal = (doc: 'terms' | 'privacy') => api.get(`/legal/${doc}`, { timeout: 10000 });

export const validatePromo = (code: string) =>
  api.get('/bookings/validate-promo', { params: { code } });

// ── Maps (server-side Google proxy) ─────────────────────────
type LatLng = { lat: number; lng: number };

export const geoStatus = () => api.get('/geo/status', { timeout: 5000 });

export const geoAutocomplete = (q: string, near?: LatLng, session?: string) =>
  api.get('/geo/autocomplete', { params: { q, ...(near ?? {}), session }, timeout: 8000 });

export const geoPlace = (placeId: string, session?: string) =>
  api.get(`/geo/place/${encodeURIComponent(placeId)}`, { params: { session }, timeout: 8000 });

export const geoReverse = (lat: number, lng: number) =>
  api.get('/geo/reverse', { params: { lat, lng }, timeout: 8000 });

export const geoRoute = (from: LatLng, to: LatLng, waypoints: LatLng[] = []) =>
  api.post('/geo/route', { from, to, waypoints }, { timeout: 10000 });

// ── Driver ──────────────────────────────────────────────────
export const setDriverOnline = (isOnline: boolean) => api.put('/drivers/status', { isOnline });
export const updateDriverLocation = (lat: number, lng: number) => api.put('/drivers/location', { lat, lng });
export const getAvailableRides = () => api.get('/drivers/rides/available');
export const acceptRide = (rideId: string) => api.post(`/drivers/rides/${rideId}/accept`);
export const markArrived = (rideId: string) => api.post(`/drivers/rides/${rideId}/arrived`);
export const startTrip = (rideId: string) => api.post(`/drivers/rides/${rideId}/start`);
export const completeTrip = (rideId: string) => api.post(`/drivers/rides/${rideId}/complete`);
export const getDriverEarnings = () => api.get('/drivers/earnings');

// ── Notifications ───────────────────────────────────────────
export const getNotifications = () => api.get('/notifications');
export const markNotificationsRead = (id?: string) => api.post('/notifications/read', id ? { id } : {});

// ── Loyalty & referrals ─────────────────────────────────────
export const getLoyalty = () => api.get('/loyalty');
export const redeemReward = (rewardId: string) => api.post('/loyalty/redeem', { rewardId });
export const getReferrals = () => api.get('/referrals');

// ── Uploads ─────────────────────────────────────────────────
/** Builds multipart form data for a picked image (web needs a Blob, native a {uri,name,type}). */
async function imageForm(uri: string, fields: Record<string, string> = {}) {
  const form = new FormData();
  Object.entries(fields).forEach(([k, v]) => form.append(k, v)); // text fields first, so the server sees them
  const ext = (uri.split('?')[0].split('.').pop() || 'jpg').toLowerCase();
  const type = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : ext === 'heic' ? 'image/heic' : 'image/jpeg';
  if (Platform.OS === 'web') {
    const blob = await (await fetch(uri)).blob();
    form.append('file', blob, `photo.${blob.type.split('/')[1] || 'jpg'}`);
  } else {
    form.append('file', { uri, name: `photo.${ext}`, type } as any);
  }
  return form;
}

const multipart = { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 };

export const uploadDriverDocument = async (kind: 'id_document' | 'license' | 'vehicle_photo', uri: string) =>
  api.post('/drivers/documents', await imageForm(uri, { kind }), multipart);

export const getDriverDocuments = () => api.get('/drivers/documents');

export const uploadProfilePhoto = async (uri: string) => api.post('/auth/photo', await imageForm(uri), multipart);

/** Hire day rates (inside / outside Greater Accra), set by admins. */
export const getHireRates = () => api.get('/bookings/hire-rates', { timeout: 8000 });

// ── Admin ───────────────────────────────────────────────────
export const adminHireRates = () => api.get('/admin/hire-rates');
export const adminSaveHireRates = (rates: Record<string, { insideAccra: number; outsideAccra: number }>) => api.put('/admin/hire-rates', { rates });
export const adminAuthStatus = () => api.get('/admin-auth/status');
export const adminAuthSetup = () => api.post('/admin-auth/setup');
export const adminAuthVerify = (code: string) => api.post('/admin-auth/verify', { code });
export const adminStats = () => api.get('/admin/stats');
export const adminDrivers = (status: 'pending' | 'approved' | 'rejected') => api.get('/admin/drivers', { params: { status } });
export const adminApproveDriver = (id: string) => api.post(`/admin/drivers/${id}/approve`);
export const adminRejectDriver = (id: string, reason: string) => api.post(`/admin/drivers/${id}/reject`, { reason });
export const adminHireBookings = (status = 'pending') => api.get('/admin/hire-bookings', { params: { status } });
export const adminSetHireStatus = (id: string, status: 'confirmed' | 'cancelled') => api.post(`/admin/hire-bookings/${id}/status`, { status });
/** Closes a hire; a late return adds the day rate per extra day. */
export const adminReturnHire = (id: string, returnedAt?: string) => api.post(`/admin/hire-bookings/${id}/return`, returnedAt ? { returnedAt } : {});
export const adminSosAlerts = (status: 'open' | 'resolved' = 'open') => api.get('/admin/sos', { params: { status } });
export const adminResolveSos = (id: string, note?: string) => api.post(`/admin/sos/${id}/resolve`, { note });

// ── Safety ──────────────────────────────────────────────────
export type EmergencyContact = { name: string; phone: string };
export const getEmergencyContacts = () => api.get<{ contacts: EmergencyContact[] }>('/safety/contacts');
export const saveEmergencyContacts = (contacts: EmergencyContact[]) => api.put<{ contacts: EmergencyContact[] }>('/safety/contacts', { contacts });
export const sendSos = (body: { rideId?: string | null; latitude?: number; longitude?: number }) =>
  api.post('/safety/sos', body, { timeout: 15000 });
export const markSosSafe = (id: string) => api.post(`/safety/sos/${id}/safe`);

// ── Payments ────────────────────────────────────────────────
export const getPaymentOptions = () =>
  api.get<{ momo: boolean; methods: string[] }>('/payments/options', { timeout: 8000 });
export const topUpWallet = (amount: number, phone: string, provider: string) =>
  api.post('/payments/topup', { amount, phone, provider });

export const getWallet = () =>
  api.get('/payments/wallet');

export default api;
