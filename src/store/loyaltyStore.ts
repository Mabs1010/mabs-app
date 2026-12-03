import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLoyalty, redeemReward } from '../services/api';
import { isLiveSession } from '../services/socket';

// 1 point per GH₵1 spent. 100 points = GH₵5 credit
export const POINTS_PER_CEDI = 1;
export const POINTS_TO_CEDI = 100;

export type Tier = 'Bronze' | 'Silver' | 'Gold' | 'Platinum';

export interface Reward { id: string; title: string; points: number; credit: number }

/** Same catalogue as the server; used offline / in demo mode. */
export const DEFAULT_REWARDS: Reward[] = [
  { id: 'credit-5', title: 'GH₵5 wallet credit', points: 100, credit: 5 },
  { id: 'credit-10', title: 'GH₵10 wallet credit', points: 200, credit: 10 },
  { id: 'credit-25', title: 'GH₵25 wallet credit', points: 500, credit: 25 },
  { id: 'credit-50', title: 'GH₵50 wallet credit', points: 1000, credit: 50 },
  { id: 'credit-110', title: 'GH₵110 wallet credit', points: 2000, credit: 110 },
];

interface LoyaltyState {
  points: number;
  totalEarned: number;
  tier: Tier;
  nextTier: { name: Tier; at: number } | null;
  rewards: Reward[];
  /** Local award (demo mode only — live points are awarded by the server). */
  addPoints: (amount: number) => void;
  /** Returns an error message, or null on success. */
  redeem: (rewardId: string) => Promise<string | null>;
  loadPoints: () => Promise<void>;
}

const TIERS: { name: Tier; min: number }[] = [
  { name: 'Platinum', min: 5000 }, { name: 'Gold', min: 2000 }, { name: 'Silver', min: 500 }, { name: 'Bronze', min: 0 },
];
const tierFor = (earned: number) => TIERS.find((t) => earned >= t.min)!.name;
const nextFor = (earned: number) => {
  const n = [...TIERS].reverse().find((t) => t.min > earned);
  return n ? { name: n.name, at: n.min } : null;
};

const persist = (points: number, totalEarned: number) =>
  AsyncStorage.setItem('loyalty_points', JSON.stringify({ points, totalEarned })).catch(() => {});

export const useLoyaltyStore = create<LoyaltyState>((set, get) => ({
  points: 0,
  totalEarned: 0,
  tier: 'Bronze',
  nextTier: { name: 'Silver', at: 500 },
  rewards: DEFAULT_REWARDS,

  addPoints: (amount) => {
    if (isLiveSession()) return;
    const earned = Math.floor(amount * POINTS_PER_CEDI);
    const points = get().points + earned;
    const totalEarned = get().totalEarned + earned;
    set({ points, totalEarned, tier: tierFor(totalEarned), nextTier: nextFor(totalEarned) });
    persist(points, totalEarned);
  },

  redeem: async (rewardId) => {
    const reward = get().rewards.find((r) => r.id === rewardId);
    if (!reward) return 'Unknown reward';
    if (isLiveSession()) {
      try {
        const res = await redeemReward(rewardId);
        const d = res.data;
        set({ points: d.points, totalEarned: d.totalEarned, tier: d.tier, nextTier: d.nextTier });
        return null;
      } catch (err: any) {
        return err?.response?.data?.error ?? 'Check your connection and try again.';
      }
    }
    if (get().points < reward.points) return `You need ${reward.points - get().points} more points`;
    const points = get().points - reward.points;
    set({ points });
    persist(points, get().totalEarned);
    return null;
  },

  loadPoints: async () => {
    if (isLiveSession()) {
      try {
        const { data } = await getLoyalty();
        set({
          points: data.points, totalEarned: data.totalEarned, tier: data.tier, nextTier: data.nextTier,
          rewards: data.rewards?.length ? data.rewards : DEFAULT_REWARDS,
        });
      } catch { /* keep last known */ }
      return;
    }
    try {
      const raw = await AsyncStorage.getItem('loyalty_points');
      if (raw) {
        const { points = 0, totalEarned = 0 } = JSON.parse(raw);
        set({ points, totalEarned, tier: tierFor(totalEarned), nextTier: nextFor(totalEarned) });
      }
    } catch { }
  },
}));
