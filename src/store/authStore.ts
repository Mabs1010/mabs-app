import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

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
}

/**
 * The API returns Supabase rows in snake_case (id_type, id_verified, …) while
 * the app uses camelCase. Storing the raw row left idType/idNumber undefined
 * on the Profile screen.
 */
export const fromApiUser = (raw: any): User => ({
  id: raw.id,
  name: raw.name ?? '',
  phone: raw.phone ?? '',
  email: raw.email ?? undefined,
  idType: raw.idType ?? raw.id_type ?? 'ghana_card',
  idNumber: raw.idNumber ?? raw.id_number ?? '',
  idVerified: raw.idVerified ?? raw.id_verified ?? false,
  profilePhoto: raw.profilePhoto ?? raw.profile_photo ?? undefined,
  rating: Number(raw.rating ?? 5),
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
    await AsyncStorage.setItem('token', token);
    await AsyncStorage.setItem('user', JSON.stringify(user));
    set({ user, token, isAuthenticated: true });
  },

  logout: async () => {
    await AsyncStorage.multiRemove(['token', 'user']);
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
      const [token, userJson] = await AsyncStorage.multiGet(['token', 'user']);
      const tokenVal = token[1];
      const userVal = userJson[1];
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
