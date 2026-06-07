import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface SettingsState {
  language: 'en' | 'tw' | 'pidgin';
  notifications: boolean;
  locationAlways: boolean;
  offlineMode: boolean;
  loaded: boolean;
  setLanguage: (lang: 'en' | 'tw' | 'pidgin') => void;
  setNotifications: (val: boolean) => void;
  setLocationAlways: (val: boolean) => void;
  setOfflineMode: (val: boolean) => void;
  loadSettings: () => Promise<void>;
}

const save = (key: string, val: any) =>
  AsyncStorage.setItem(`settings_${key}`, JSON.stringify(val));

export const useSettingsStore = create<SettingsState>((set) => ({
  language: 'en',
  notifications: true,
  locationAlways: false,
  offlineMode: false,
  loaded: false,

  setLanguage: (lang) => { set({ language: lang }); save('language', lang); },
  setNotifications: (val) => { set({ notifications: val }); save('notifications', val); },
  setLocationAlways: (val) => { set({ locationAlways: val }); save('locationAlways', val); },
  setOfflineMode: (val) => { set({ offlineMode: val }); save('offlineMode', val); },

  loadSettings: async () => {
    try {
      const keys = ['language', 'notifications', 'locationAlways', 'offlineMode'];
      const results = await AsyncStorage.multiGet(keys.map((k) => `settings_${k}`));
      const parsed: any = {};
      results.forEach(([key, val]) => {
        if (val !== null) parsed[key.replace('settings_', '')] = JSON.parse(val);
      });
      set({ ...parsed, loaded: true });
    } catch {
      set({ loaded: true });
    }
  },
}));
