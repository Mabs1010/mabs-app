import type { User } from '../store/authStore';

/**
 * Demo fallbacks let the app be clicked through without the backend running
 * (mock drivers, simulated rides, auto-login when OTP verification fails, …).
 *
 * They are ONLY active in development builds. Release builds always surface the
 * real API error instead of silently faking a successful login, ride or booking.
 */
export const DEMO_FALLBACKS = __DEV__;

/** Token used by the dev-only "skip login" shortcut. The backend will reject it. */
export const DEV_TOKEN = 'dev-token';

/** Mock rider used by the dev-only login shortcuts. */
export const DEV_USER: User = {
  id: 'dev-001', name: 'Kwame Mensah', phone: '+233201234567',
  idType: 'ghana_card', idNumber: 'GHA-123456789-0',
  idVerified: true, rating: 4.9,
};
