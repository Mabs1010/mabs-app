import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { create } from 'zustand';
import { API_BASE_URL } from './api';
import { useAuthStore } from '../store/authStore';
import { DEV_TOKEN } from '../utils/devMode';
import { useChatStore } from '../store/chatStore';

/**
 * One authenticated Socket.io connection for the whole app.
 *
 * - Auth uses the same JWT as the REST API (the server rejects anonymous sockets).
 * - Ride rooms the app has joined are re-joined automatically after a
 *   reconnect, and the server answers each join with a `ride_snapshot`, so a
 *   phone that drops signal mid-ride catches up on anything it missed.
 */
export const SOCKET_URL = API_BASE_URL.replace(/\/api\/?$/, '');

type Status = 'offline' | 'connecting' | 'online';
export const useSocketStatus = create<{ status: Status }>(() => ({ status: 'offline' }));

let socket: Socket | null = null;
let socketToken: string | null = null;
const rooms = new Set<string>();

/** True when signed in with a real account (not the dev "skip login" token). */
export const isLiveSession = () => {
  const t = useAuthStore.getState().token;
  return !!t && t !== DEV_TOKEN;
};

export function connectSocket(token: string) {
  if (socket && socketToken === token) return socket;
  disconnectSocket();
  socketToken = token;
  useSocketStatus.setState({ status: 'connecting' });
  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 10000,
  });
  socket.on('connect', () => {
    useSocketStatus.setState({ status: 'online' });
    rooms.forEach((id) => socket?.emit('join_ride', id));
    if (adminRoomToken) socket?.emit('admin_join', adminRoomToken);
  });
  socket.on('disconnect', () => useSocketStatus.setState({ status: 'connecting' }));
  // Chat is collected app-wide so messages that arrive while the chat screen
  // is closed aren't lost (and can show as unread).
  socket.on('chat_message', (m: any) => {
    if (!m?.rideId || typeof m.message !== 'string') return;
    useChatStore.getState().add({
      id: String(m.id), rideId: m.rideId, text: m.message,
      senderType: m.senderType === 'driver' ? 'driver' : 'user',
      time: m.time ?? new Date().toISOString(),
    });
  });
  socket.on('connect_error', (err) => {
    useSocketStatus.setState({ status: 'connecting' });
    // A rejected token won't fix itself by retrying.
    if (err?.message === 'unauthorized') { socket?.disconnect(); useSocketStatus.setState({ status: 'offline' }); }
  });
  return socket;
}

export function disconnectSocket() {
  socket?.removeAllListeners();
  socket?.disconnect();
  socket = null;
  socketToken = null;
  rooms.clear();
  adminRoomToken = null;
  useSocketStatus.setState({ status: 'offline' });
}

export const getSocket = () => socket;

// Live SOS alerts for admins, after two-step sign-in (re-sent on reconnect).
let adminRoomToken: string | null = null;
export function joinAdmins(adminToken: string) {
  adminRoomToken = adminToken;
  if (socket?.connected) socket.emit('admin_join', adminToken);
}

export function joinRide(rideId: string) {
  rooms.add(rideId);
  if (socket?.connected) socket.emit('join_ride', rideId);
}

export function leaveRide(rideId: string) {
  rooms.delete(rideId);
  socket?.emit('leave_ride', rideId);
}

export function sendChat(rideId: string, message: string) {
  socket?.emit('chat_message', { rideId, message });
}

export function sendDriverLocation(lat: number, lng: number, rideId?: string | null, heading?: number | null) {
  socket?.emit('driver_location_update', { lat, lng, rideId: rideId ?? undefined, heading: heading ?? undefined });
}

/** Subscribe to a socket event for the lifetime of a component. */
export function useSocketEvent<T = any>(event: string, handler: (payload: T) => void, enabled = true) {
  const ref = useRef(handler);
  ref.current = handler;
  const status = useSocketStatus((s) => s.status);
  useEffect(() => {
    if (!enabled || !socket) return;
    const fn = (p: T) => ref.current(p);
    socket.on(event, fn);
    return () => { socket?.off(event, fn); };
  }, [event, enabled, status]);
}

/** Keeps the connection in step with the signed-in session. Mount once near the root. */
export function useSocketSession() {
  const token = useAuthStore((s) => s.token);
  useEffect(() => {
    if (token && token !== DEV_TOKEN) connectSocket(token);
    else disconnectSocket();
  }, [token]);
}

/** Role in the signed-in JWT ('driver' | 'user'), or null for the dev token / no session. */
export function tokenRole(): 'driver' | 'user' | null {
  const t = useAuthStore.getState().token;
  if (!t || t === DEV_TOKEN) return null;
  try {
    const part = t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = JSON.parse(globalThis.atob(part.padEnd(part.length + ((4 - (part.length % 4)) % 4), '=')));
    return json.type === 'driver' ? 'driver' : 'user';
  } catch {
    return null;
  }
}
