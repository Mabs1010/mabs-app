import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearToken, getToken, setToken } from '../services/tokenStore';

export type IDType = 'ghana_card' | 'voters_id';

export interface User {
  id: string;
  name: string;
  phone: string;
  email?: string;
  idType: IDType;
  idNumber: string;
  idVerified: boolean;
  profilePhoto?: string;
  rating: number;
  /** 'driver' accounts get the driver app; everything else is a rider. */
  role?: 'rider' | 'driver';
  referralCode?: string;
  walletBalance?: number;
  totalTrips?: number;
  // driver-only
  licenseNumber?: string;
  applicationStatus?: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string | null;
  vehicles?: DriverVehicle[];
  savedPlaces?: { home?: SavedPlace; work?: SavedPlace };
  isAdmin?: boolean;
}

export interface SavedPlace { address: string; latitude: number; longitude: number }

export interface DriverVehicle {
  id: string;
  vehicleType: string;
  make: string;
  model: string;
  year: number;
  color: string;
  plateNumber: string;
  isVerified: boolean;
}

/**
 * The API returns Supabase rows in snake_case (id_type, id_verified, …) while
 * the app uses camelCase. Storing the raw row left idType/idNumber undefined
 * on the Profile screen.
 */
export const fromApiUser = (raw: any, role?: 'rider' | 'driver'): User => ({
  id: raw.id,
  name: raw.name ?? '',
  phone: raw.phone ?? '',
  email: raw.email ?? undefined,
  idType: raw.idType ?? raw.id_type ?? 'ghana_card',
  idNumber: raw.idNumber ?? raw.id_number ?? '',
  idVerified: raw.idVerified ?? raw.id_verified ?? false,
  profilePhoto: raw.profilePhoto ?? raw.profile_photo ?? undefined,
  rating: Number(raw.rating ?? 5),
  role: role ?? raw.role ?? 'rider',
  referralCode: raw.referralCode ?? raw.referral_code ?? undefined,
  walletBalance: raw.walletBalance ?? (raw.wallet_balance != null ? Number(raw.wallet_balance) : undefined),
  totalTrips: raw.totalTrips ?? raw.total_trips ?? undefined,
  licenseNumber: raw.licenseNumber ?? raw.license_number ?? undefined,
  applicationStatus: raw.applicationStatus ?? raw.application_status ?? undefined,
  rejectionReason: raw.rejectionReason ?? raw.rejection_reason ?? null,
  isAdmin: raw.isAdmin ?? raw.is_admin ?? false,
  savedPlaces: Object.fromEntries(Object.entries(raw.savedPlaces ?? raw.saved_places ?? {}).map(([k, p]: [string, any]) => [
    k, { address: p.address, latitude: Number(p.latitude ?? p.lat), longitude: Number(p.longitude ?? p.lng) },
  ])),
  vehicles: (raw.vehicles ?? []).map((v: any) => ({
    id: v.id,
    vehicleType: v.vehicleType ?? v.vehicle_type,
    make: v.make, model: v.model, year: Number(v.year), color: v.color,
    plateNumber: v.plateNumber ?? v.plate_number,
    isVerified: v.isVerified ?? v.is_verified ?? false,
  })),
});

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setUser: (user: User, token: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (data: Partial<User>) => void;
  restoreSession: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: true,

  setUser: async (user, token) => {
    await setToken(token);
    await AsyncStorage.setItem('user', JSON.stringify(user));
    set({ user, token, isAuthenticated: true });
  },

  logout: async () => {
    await clearToken();
    await AsyncStorage.removeItem('user');
    set({ user: null, token: null, isAuthenticated: false });
  },

  updateUser: (data) =>
    set((state) => {
      const updated = state.user ? { ...state.user, ...data } : null;
      if (updated) AsyncStorage.setItem('user', JSON.stringify(updated));
      return { user: updated };
    }),

  restoreSession: async () => {
    try {
      const tokenVal = await getToken();
      const userVal = await AsyncStorage.getItem('user');
      if (tokenVal && userVal) {
        set({ token: tokenVal, user: fromApiUser(JSON.parse(userVal)), isAuthenticated: true });
      }
    } catch {
      // session restore failed, stay logged out
    } finally {
      set({ isLoading: false });
    }
  },
}));
