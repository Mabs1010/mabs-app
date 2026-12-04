import type { IconName } from '../ui/Icon';
/**
 * MABS Mock Data & Visual Utilities
 * Provides realistic demo data and visual helpers so the app looks
 * polished without real photos or backend data.
 */

// ─── Avatar colour palette ───────────────────────────────────────────────────
// Each driver/rider gets a deterministic colour based on their name.
// [background, text] — soft tints with deep text so initials stay readable.
const AVATAR_COLORS: [string, string][] = [
  ['#F6E7C1', '#6B4A00'], // gold
  ['#DDEEE3', '#1F5C3A'], // green
  ['#DFE7F6', '#26427F'], // blue
  ['#F5DFD9', '#8A2E1B'], // terracotta
  ['#EADFF2', '#5B2F73'], // plum
  ['#D9ECEE', '#1E5A62'], // teal
  ['#EFE3D3', '#5C3B1E'], // cocoa
  ['#F3DCE5', '#7E2347'], // rose
];

export const getAvatarColors = (name: string): [string, string] => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

export const getInitials = (name: string): string => {
  const parts = name.trim().split(' ');
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
};

// ─── Car colour swatches ─────────────────────────────────────────────────────
export const CAR_COLOR_MAP: Record<string, { bg: string; border: string; dot: string }> = {
  Silver:  { bg: '#F5F5F5', border: '#BDBDBD', dot: '#9E9E9E' },
  White:   { bg: '#FFFFFF', border: '#E0E0E0', dot: '#BDBDBD' },
  Black:   { bg: '#212121', border: '#424242', dot: '#616161' },
  Grey:    { bg: '#EEEEEE', border: '#9E9E9E', dot: '#757575' },
  Blue:    { bg: '#E3F2FD', border: '#1E88E5', dot: '#1565C0' },
  Red:     { bg: '#FFEBEE', border: '#E53935', dot: '#B71C1C' },
  Gold:    { bg: '#FFF8E1', border: '#D4A017', dot: '#B8860B' },
  Green:   { bg: '#E8F5E9', border: '#43A047', dot: '#1B5E20' },
  Brown:   { bg: '#EFEBE9', border: '#6D4C41', dot: '#3E2723' },
  Orange:  { bg: '#FFF3E0', border: '#FB8C00', dot: '#E65100' },
};

export const getCarColors = (color: string) =>
  CAR_COLOR_MAP[color] ?? { bg: '#F5F5F5', border: '#BDBDBD', dot: '#9E9E9E' };


// ─── Mock drivers ─────────────────────────────────────────────────────────────
export interface MockDriver {
  id: string;
  vehicleTypeId: string;
  make: string;
  model: string;
  year: number;
  color: string;
  plate: string;
  driverName: string;
  driverRating: number;
  driverTrips: number;
  available: boolean;
  eta: string;
  city: string;
  phone: string;
  latitude: number;
  longitude: number;
  bio: string;
}

export const MOCK_DRIVERS: MockDriver[] = [
  {
    id: 'c1', vehicleTypeId: 'saloon', make: 'Toyota', model: 'Corolla',
    year: 2021, color: 'Silver', plate: 'GR-2341-21',
    driverName: 'Kofi Asante', driverRating: 4.9, driverTrips: 312,
    available: true, eta: '3 min', city: 'Accra',
    phone: '+233201234567', latitude: 5.6045, longitude: -0.1860,
    bio: '5 years experience. Love music & safe drives.',
  },
  {
    id: 'c2', vehicleTypeId: 'suv', make: 'Toyota', model: 'Land Cruiser',
    year: 2020, color: 'White', plate: 'AS-1122-20',
    driverName: 'Yaw Boateng', driverRating: 4.8, driverTrips: 198,
    available: true, eta: '6 min', city: 'Accra',
    phone: '+233209876543', latitude: 5.6070, longitude: -0.1890,
    bio: 'Intercity specialist. Kumasi–Accra in comfort.',
  },
  {
    id: 'c3', vehicleTypeId: 'pickup', make: 'Ford', model: 'Ranger',
    year: 2022, color: 'Black', plate: 'GW-5543-22',
    driverName: 'Kwesi Mensah', driverRating: 4.7, driverTrips: 145,
    available: true, eta: '8 min', city: 'Kumasi',
    phone: '+233244111222', latitude: 6.6885, longitude: -1.6244,
    bio: 'Offroad & cargo expert. Nothing stops us.',
  },
  {
    id: 'c4', vehicleTypeId: 'minivan', make: 'Toyota', model: 'HiAce',
    year: 2019, color: 'White', plate: 'GR-8821-19',
    driverName: 'Abena Sarpong', driverRating: 4.9, driverTrips: 421,
    available: true, eta: '10 min', city: 'Accra',
    phone: '+233274333444', latitude: 5.6010, longitude: -0.1850,
    bio: 'Group travel expert. Airport runs welcome.',
  },
  {
    id: 'c5', vehicleTypeId: 'saloon', make: 'Hyundai', model: 'Elantra',
    year: 2022, color: 'Blue', plate: 'GR-3312-22',
    driverName: 'Esi Darko', driverRating: 4.6, driverTrips: 89,
    available: false, eta: '—', city: 'Accra',
    phone: '+233261555666', latitude: 5.6020, longitude: -0.1900,
    bio: 'New driver, excellent ratings so far!',
  },
  {
    id: 'c6', vehicleTypeId: 'suv', make: 'Mitsubishi', model: 'Pajero',
    year: 2020, color: 'Grey', plate: 'NR-4421-20',
    driverName: 'Nana Osei', driverRating: 4.8, driverTrips: 267,
    available: true, eta: '4 min', city: 'Tamale',
    phone: '+233244777888', latitude: 9.4008, longitude: -0.8393,
    bio: 'Northern regions coverage. Reliable 4x4.',
  },
  {
    id: 'c7', vehicleTypeId: 'bus', make: 'Toyota', model: 'Coaster',
    year: 2018, color: 'White', plate: 'GR-9901-18',
    driverName: 'Kwame Frimpong', driverRating: 4.7, driverTrips: 534,
    available: true, eta: '15 min', city: 'Accra',
    phone: '+233209999000', latitude: 5.6055, longitude: -0.1820,
    bio: 'Corporate & school runs. 15+ yrs experience.',
  },
  {
    id: 'c8', vehicleTypeId: 'pickup', make: 'Toyota', model: 'Hilux',
    year: 2021, color: 'Red', plate: 'WR-2211-21',
    driverName: 'Fiifi Aidoo', driverRating: 4.5, driverTrips: 76,
    available: true, eta: '12 min', city: 'Takoradi',
    phone: '+233271000111', latitude: 4.8845, longitude: -1.7554,
    bio: 'Western region specialist. Oil city routes.',
  },
];

// ─── Mock ride requests (for driver home) ────────────────────────────────────
export const MOCK_RIDE_REQUESTS = [
  {
    id: 'r1', riderName: 'Kwame Mensah', pickup: 'East Legon, Accra',
    destination: 'Accra Mall, Spintex', distance: '8.2 km',
    price: 45, vehicleType: 'Saloon Car', time: '2 min away',
    riderRating: 4.7, riderTrips: 23,
  },
  {
    id: 'r2', riderName: 'Ama Owusu', pickup: 'Osu, Accra',
    destination: 'Kotoka Airport', distance: '12.5 km',
    price: 65, vehicleType: 'SUV', time: '5 min away',
    riderRating: 4.9, riderTrips: 55,
  },
  {
    id: 'r3', riderName: 'Yoofi Tetteh', pickup: 'Dzorwulu, Accra',
    destination: 'Tema Community 1', distance: '22.0 km',
    price: 90, vehicleType: 'Saloon Car', time: '8 min away',
    riderRating: 4.5, riderTrips: 8,
  },
];

// ─── Ride history mock ────────────────────────────────────────────────────────
export const MOCK_RIDE_HISTORY = [
  { id: 'h1', from: 'East Legon', to: 'Accra Mall', date: 'Today, 9:15 AM', amount: 28, status: 'completed', driver: 'Kofi Asante', rating: 5 },
  { id: 'h2', from: 'Osu', to: 'Kotoka Airport', date: 'Yesterday, 6:30 AM', amount: 45, status: 'completed', driver: 'Yaw Boateng', rating: 4 },
  { id: 'h3', from: 'Tema', to: 'University of Ghana', date: 'Mon, 2:00 PM', amount: 60, status: 'completed', driver: 'Abena Sarpong', rating: 5 },
  { id: 'h4', from: 'Kumasi', to: 'Accra', date: 'Sat, 7:00 AM', amount: 150, status: 'completed', driver: 'Kwesi Mensah', rating: 4 },
  { id: 'h5', from: 'Cantonments', to: 'Madina', date: 'Fri, 11:30 AM', amount: 22, status: 'cancelled', driver: '—', rating: 0 },
];

// ─── Wallet transactions mock ─────────────────────────────────────────────────
export const MOCK_TRANSACTIONS: { id: string; type: string; desc: string; amount: number; date: string; icon: IconName }[] = [
  { id: 't1', type: 'debit',  desc: 'Ride to Accra Mall',       amount: -28,  date: 'Today, 9:15 AM',    icon: 'car' },
  { id: 't2', type: 'credit', desc: 'Top-up via MTN MoMo',      amount: 100,  date: 'Today, 8:00 AM',    icon: 'phone' },
  { id: 't3', type: 'credit', desc: 'Referral bonus – Kofi B.', amount: 10,   date: 'Yesterday',          icon: 'gift' },
  { id: 't4', type: 'debit',  desc: 'Ride to Airport',          amount: -45,  date: 'Mon, 6:30 AM',      icon: 'plane' },
  { id: 't5', type: 'debit',  desc: 'Hire – Kumasi trip',       amount: -150, date: 'Sat, 7:00 AM',      icon: 'pickup' },
  { id: 't6', type: 'credit', desc: 'Cashback – weekly promo',  amount: 5,    date: 'Fri',                icon: 'money' },
];

