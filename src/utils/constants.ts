export const COLORS = {
  primary: '#D4A017',      // MABS gold
  secondary: '#3E1C00',    // Deep brown (dark backgrounds)
  accent: '#B8860B',       // Darker gold for highlights
  background: '#FDF8F0',   // Warm off-white background
  white: '#FFFFFF',
  black: '#000000',
  gray: '#9E9E9E',
  lightGray: '#EDE0CC',    // Warm light brown-gray
  success: '#4CAF50',
  error: '#F44336',
  text: '#1A0A00',         // Very dark brown for text
  textLight: '#7D5A3C',    // Medium brown for secondary text
};

export const FONTS = {
  regular: 'System',
  bold: 'System',
};

export const API_BASE_URL = 'https://api.mabsgh.com/v1';

export const GHANA_REGIONS = [
  'Greater Accra', 'Ashanti', 'Western', 'Eastern', 'Central',
  'Northern', 'Upper East', 'Upper West', 'Volta', 'Brong-Ahafo',
  'Oti', 'Bono East', 'Ahafo', 'Savannah', 'North East', 'Western North',
];

export const ID_TYPES = [
  { label: 'Ghana Card', value: 'ghana_card' },
  { label: "Voter's ID", value: 'voters_id' },
];

export type TripType = 'short' | 'long';

export interface VehicleType {
  id: string;
  name: string;
  description: string;
  icon: string;
  seats: number;
  pricePerDay: number;       // GH₵ per day for long hire
  pricePerKm: number;        // GH₵ per km for short trips
  baseFare: number;          // GH₵ base fare
  features: string[];
  suitable: string[];        // e.g. ['city', 'intercity', 'offroad']
}

export const VEHICLE_TYPES: VehicleType[] = [
  {
    id: 'saloon',
    name: 'Saloon Car',
    description: 'Comfortable city & intercity rides',
    icon: '🚗',
    seats: 4,
    pricePerDay: 350,
    pricePerKm: 3.5,
    baseFare: 15,
    features: ['AC', 'Music', '4 seats'],
    suitable: ['city', 'intercity'],
  },
  {
    id: 'suv',
    name: 'SUV / 4x4',
    description: 'Spacious, great for any terrain',
    icon: '🚙',
    seats: 7,
    pricePerDay: 550,
    pricePerKm: 5.5,
    baseFare: 25,
    features: ['AC', '4WD', '7 seats', 'Luggage space'],
    suitable: ['city', 'intercity', 'offroad'],
  },
  {
    id: 'pickup',
    name: 'Pickup Truck',
    description: 'Cargo & rugged terrain across Ghana',
    icon: '🛻',
    seats: 3,
    pricePerDay: 480,
    pricePerKm: 4.8,
    baseFare: 20,
    features: ['4WD', 'Cargo bed', 'Offroad'],
    suitable: ['intercity', 'offroad', 'cargo'],
  },
  {
    id: 'minivan',
    name: 'Minivan / CVU',
    description: 'Groups, families & long distance',
    icon: '🚐',
    seats: 10,
    pricePerDay: 650,
    pricePerKm: 6.5,
    baseFare: 30,
    features: ['AC', '10 seats', 'Luggage', 'Long distance'],
    suitable: ['intercity', 'group', 'city'],
  },
  {
    id: 'bus',
    name: 'Mini Bus',
    description: 'Corporate & large group travel',
    icon: '🚌',
    seats: 18,
    pricePerDay: 900,
    pricePerKm: 9.0,
    baseFare: 50,
    features: ['AC', '18 seats', 'Corporate', 'Long distance'],
    suitable: ['intercity', 'group', 'corporate'],
  },
];

export const GHANA_CITIES = [
  { name: 'Accra', region: 'Greater Accra', lat: 5.6037, lng: -0.1870 },
  { name: 'Kumasi', region: 'Ashanti', lat: 6.6885, lng: -1.6244 },
  { name: 'Tamale', region: 'Northern', lat: 9.4008, lng: -0.8393 },
  { name: 'Takoradi', region: 'Western', lat: 4.8845, lng: -1.7554 },
  { name: 'Cape Coast', region: 'Central', lat: 5.1315, lng: -1.2795 },
  { name: 'Sunyani', region: 'Bono', lat: 7.3349, lng: -2.3123 },
  { name: 'Koforidua', region: 'Eastern', lat: 6.0940, lng: -0.2590 },
  { name: 'Ho', region: 'Volta', lat: 6.6011, lng: 0.4712 },
  { name: 'Bolgatanga', region: 'Upper East', lat: 10.7856, lng: -0.8514 },
  { name: 'Wa', region: 'Upper West', lat: 10.0601, lng: -2.5099 },
  { name: 'Techiman', region: 'Bono East', lat: 7.5833, lng: -1.9333 },
  { name: 'Tema', region: 'Greater Accra', lat: 5.6698, lng: -0.0166 },
];
