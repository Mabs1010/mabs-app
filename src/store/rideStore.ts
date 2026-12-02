import { create } from 'zustand';

export interface Location {
  latitude: number;
  longitude: number;
  address: string;
}

export interface Driver {
  id: string;
  name: string;
  phone: string;
  photo: string;
  rating: number;
  vehicleMake: string;
  vehicleModel: string;
  vehicleColor: string;
  plateNumber: string;
  latitude: number;
  longitude: number;
}

export type RideStatus =
  | 'idle'
  | 'searching'
  | 'driver_found'
  | 'driver_arriving'
  | 'in_ride'
  | 'completed'
  | 'cancelled';

export type TripMode = 'short' | 'long';

export interface HireBooking {
  vehicleTypeId: string;
  pickup: Location;
  destination: Location;
  tripMode: TripMode;
  days: number;           // for long hire
  startDate: string;
  startTime: string;
  passengers: number;
  notes: string;
  estimatedKm: number;
  estimatedPrice: number;
  promoDiscount: number;
}

interface RideState {
  pickup: Location | null;
  destination: Location | null;
  selectedVehicleType: string;
  driver: Driver | null;
  rideId: string | null;
  status: RideStatus;
  estimatedPrice: number;
  estimatedTime: number;
  nearbyDrivers: Driver[];
  tripMode: TripMode;
  hireBooking: HireBooking | null;

  setPickup: (location: Location) => void;
  setDestination: (location: Location) => void;
  setVehicleType: (type: string) => void;
  setDriver: (driver: Driver) => void;
  setRideId: (id: string | null) => void;
  setStatus: (status: RideStatus) => void;
  setNearbyDrivers: (drivers: Driver[]) => void;
  setEstimates: (price: number, time: number) => void;
  setTripMode: (mode: TripMode) => void;
  setHireBooking: (booking: HireBooking) => void;
  resetRide: () => void;
}

export const useRideStore = create<RideState>((set) => ({
  pickup: null,
  destination: null,
  selectedVehicleType: 'saloon',
  driver: null,
  rideId: null,
  status: 'idle',
  estimatedPrice: 0,
  estimatedTime: 0,
  nearbyDrivers: [],
  tripMode: 'short',
  hireBooking: null,

  setPickup: (location) => set({ pickup: location }),
  setDestination: (location) => set({ destination: location }),
  setVehicleType: (type) => set({ selectedVehicleType: type }),
  setDriver: (driver) => set({ driver }),
  setRideId: (id) => set({ rideId: id }),
  setStatus: (status) => set({ status }),
  setNearbyDrivers: (drivers) => set({ nearbyDrivers: drivers }),
  setEstimates: (price, time) => set({ estimatedPrice: price, estimatedTime: time }),
  setTripMode: (mode) => set({ tripMode: mode }),
  setHireBooking: (booking) => set({ hireBooking: booking }),
  // Keeps `pickup` (the rider's current location): HomeScreen only fetches it
  // on first mount, so clearing it here broke the next booking with
  // "Location needed" until the app was restarted.
  resetRide: () =>
    set({
      destination: null,
      driver: null,
      rideId: null,
      status: 'idle',
      estimatedPrice: 0,
      estimatedTime: 0,
      hireBooking: null,
      nearbyDrivers: [],
    }),
}));
