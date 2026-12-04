import { create } from 'zustand';

export interface ChatMessage {
  id: string;
  rideId: string;
  text: string;
  /** 'user' = rider, 'driver' = driver (as sent by the server) */
  senderType: 'user' | 'driver';
  time: string;
}

interface ChatState {
  byRide: Record<string, ChatMessage[]>;
  unread: Record<string, number>;
  /** Ride whose chat screen is open (its messages don't count as unread). */
  openRide: string | null;
  add: (m: ChatMessage) => void;
  setOpen: (rideId: string | null) => void;
  clear: (rideId: string) => void;
}

/**
 * Messages are kept per ride for the session, so ones that arrive while the
 * chat screen is closed are still there (and counted as unread) when it opens.
 */
export const useChatStore = create<ChatState>((set) => ({
  byRide: {},
  unread: {},
  openRide: null,
  add: (m) => set((s) => {
    const list = s.byRide[m.rideId] ?? [];
    if (list.some((x) => x.id === m.id)) return s;
    return {
      byRide: { ...s.byRide, [m.rideId]: [...list, m] },
      unread: s.openRide === m.rideId ? s.unread : { ...s.unread, [m.rideId]: (s.unread[m.rideId] ?? 0) + 1 },
    };
  }),
  setOpen: (rideId) => set((s) => ({ openRide: rideId, unread: rideId ? { ...s.unread, [rideId]: 0 } : s.unread })),
  clear: (rideId) => set((s) => {
    const byRide = { ...s.byRide }; const unread = { ...s.unread };
    delete byRide[rideId]; delete unread[rideId];
    return { byRide, unread };
  }),
}));
