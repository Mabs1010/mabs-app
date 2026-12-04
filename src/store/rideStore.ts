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

export interface LivePosition {
  latitude: number;
  longitude: number;
  heading?: number | null;
  /** ms timestamp of the update */
  at: number;
}

export interface RouteLine {
  points: { latitude: number; longitude: number }[];
  distanceKm: number;
  durationMin: number;
}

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
  /** Latest position pushed by the assigned driver over the socket. */
  driverLocation: LivePosition | null;
  /** Planned trip route (pickup → destination). */
  route: RouteLine | null;

  setPickup: (location: Location) => void;
  setDestination: (location: Location) => void;
  setVehicleType: (type: string) => void;
  setDriver: (driver: Driver | null) => void;
  setRideId: (id: string | null) => void;
  setStatus: (status: RideStatus) => void;
  setNearbyDrivers: (drivers: Driver[]) => void;
  setEstimates: (price: number, time: number) => void;
  setTripMode: (mode: TripMode) => void;
  setHireBooking: (booking: HireBooking) => void;
  setDriverLocation: (pos: LivePosition | null) => void;
  setRoute: (route: RouteLine | null) => void;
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
  driverLocation: null,
  route: null,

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
  setDriverLocation: (pos) => set({ driverLocation: pos }),
  setRoute: (route) => set({ route }),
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
      driverLocation: null,
      route: null,
    }),
}));

/** Maps the API's driver row (snake_case, nested vehicles) to the app's Driver. */
export const fromApiDriver = (d: any): Driver => {
  const v = d?.vehicles?.[0] ?? d?.vehicle ?? {};
  return {
    id: d?.id ?? '',
    name: d?.name ?? 'Your driver',
    phone: d?.phone ?? '',
    photo: d?.profile_photo ?? '',
    rating: Number(d?.rating ?? 5),
    vehicleMake: v.make ?? d?.vehicleMake ?? '',
    vehicleModel: v.model ?? d?.vehicleModel ?? '',
    vehicleColor: v.color ?? d?.vehicleColor ?? '',
    plateNumber: v.plate_number ?? d?.plateNumber ?? '',
    latitude: Number(d?.current_lat ?? d?.latitude ?? 0),
    longitude: Number(d?.current_lng ?? d?.longitude ?? 0),
  };
};
