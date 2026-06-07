import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

// 1 point per GH₵1 spent. 100 points = GH₵5 discount
export const POINTS_PER_CEDI = 1;
export const POINTS_TO_CEDI = 100; // 100 points = GH₵5

interface LoyaltyState {
  points: number;
  totalEarned: number;
  totalRedeemed: number;
  tier: 'Bronze' | 'Silver' | 'Gold' | 'Platinum';
  addPoints: (amount: number) => void;
  redeemPoints: (points: number) => boolean;
  loadPoints: () => Promise<void>;
}

const getTier = (points: number): LoyaltyState['tier'] => {
  if (points >= 5000) return 'Platinum';
  if (points >= 2000) return 'Gold';
  if (points >= 500) return 'Silver';
  return 'Bronze';
};

export const useLoyaltyStore = create<LoyaltyState>((set, get) => ({
  points: 0,
  totalEarned: 0,
  totalRedeemed: 0,
  tier: 'Bronze',

  addPoints: (amount) => {
    const earned = Math.floor(amount * POINTS_PER_CEDI);
    const newPoints = get().points + earned;
    const newTotal = get().totalEarned + earned;
    set({ points: newPoints, totalEarned: newTotal, tier: getTier(newPoints) });
    AsyncStorage.setItem('loyalty_points', JSON.stringify({ points: newPoints, totalEarned: newTotal, totalRedeemed: get().totalRedeemed }));
  },

  redeemPoints: (points) => {
    if (get().points < points) return false;
    const newPoints = get().points - points;
    const newRedeemed = get().totalRedeemed + points;
    set({ points: newPoints, totalRedeemed: newRedeemed, tier: getTier(newPoints) });
    AsyncStorage.setItem('loyalty_points', JSON.stringify({ points: newPoints, totalEarned: get().totalEarned, totalRedeemed: newRedeemed }));
    return true;
  },

  loadPoints: async () => {
    try {
      const data = await AsyncStorage.getItem('loyalty_points');
      if (data) {
        const { points, totalEarned, totalRedeemed } = JSON.parse(data);
        set({ points, totalEarned, totalRedeemed, tier: getTier(points) });
      }
    } catch { }
  },
}));
