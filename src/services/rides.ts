import { getRide } from './api';
import { fromApiDriver, RideStatus, useRideStore } from '../store/rideStore';
import { navigationRef } from '../navigation/navigationRef';

const ACTIVE: RideStatus[] = ['searching', 'driver_found', 'driver_arriving', 'in_ride'];

/**
 * Loads a ride from the API into the ride store and opens live tracking —
 * used when a scheduled ride is dispatched, from a notification, or from Trips.
 * Returns false if the ride isn't active any more.
 */
export async function resumeRide(rideId: string): Promise<boolean> {
  try {
    const res = await getRide(rideId);
    const r = res.data?.ride;
    if (!r || !ACTIVE.includes(r.status)) return false;
    const s = useRideStore.getState();
    s.setPickup({ latitude: Number(r.pickup_lat), longitude: Number(r.pickup_lng), address: r.pickup_address });
    s.setDestination({ latitude: Number(r.dest_lat), longitude: Number(r.dest_lng), address: r.dest_address });
    s.setVehicleType(r.vehicle_type);
    s.setEstimates(Number(r.estimated_price ?? 0), s.estimatedTime);
    s.setRideId(r.id);
    s.setStatus(r.status);
    s.setDriver(r.drivers ? fromApiDriver(r.drivers) : null);
    s.setDriverLocation(null);
    s.setRoute(null);
    if (navigationRef.isReady()) (navigationRef as any).navigate('RideTracking');
    return true;
  } catch {
    return false;
  }
}
