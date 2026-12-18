import type { User } from '../store/authStore';

/**
 * Demo fallbacks let the app be clicked through without the backend running
 * (mock drivers, simulated rides, auto-login when OTP verification fails, …).
 *
 * They are ONLY active in development builds. Release builds always surface the
 * real API error instead of silently faking a successful login, ride or booking.
 */
export const DEMO_FALLBACKS = __DEV__ || process.env.EXPO_PUBLIC_DEMO_MODE === 'true';

/**
 * Demo build (eas build --profile demo): a stand-alone app for showing MABS
 * without a server. It never goes online; every screen runs on sample data,
 * and sign-in accepts any number and any 6-digit code.
 */
export const DEMO_MODE = process.env.EXPO_PUBLIC_DEMO_MODE === 'true';

/** Token used by the dev-only "skip login" shortcut. The backend will reject it. */
export const DEV_TOKEN = 'dev-token';

/** Mock rider used by the dev-only login shortcuts. */
export const DEV_USER: User = {
  id: 'dev-001', name: 'Kwame Mensah', phone: '+233201234567',
  idType: 'ghana_card', idNumber: 'GHA-123456789-0',
  idVerified: true, rating: 4.9,
};

/** Mock driver for the dev-only "skip login" in driver mode. */
export const DEV_DRIVER: User = {
  id: 'dev-drv-001', name: 'Kofi Asante', phone: '+233209876543',
  idType: 'ghana_card', idNumber: 'GHA-987654321-0', idVerified: true, rating: 4.9,
  role: 'driver', applicationStatus: 'approved', licenseNumber: 'DL-0001234',
  vehicles: [{ id: 'v1', vehicleType: 'saloon', make: 'Toyota', model: 'Corolla', year: 2021, color: 'Silver', plateNumber: 'GR-2341-21', isVerified: true }],
};
