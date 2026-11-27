import { MOCK_CAR_PARKS } from '../data/mockCarParks';
import { calculateHaversineKm, resolvePostalCode } from '../data/singaporePostalSectors';
import {
  AvailabilityStatus,
  CarPark,
  CarParkWithDistance,
  VehicleLotType,
} from '../types/carpark';

export interface CarParkFetchResult {
  source: 'lta-datamall' | 'preview' | 'fallback';
  configured: boolean;
  lastUpdated: string;
  carParks: CarPark[];
  error?: string;
}

/**
 * Fetches Singapore car park availability from the backend `/api/carparks` proxy.
 * When `LTA_DATAMALL_API_KEY` is configured on the server, live LTA DataMall v2
 * records are returned; otherwise it returns the local Singapore dataset cleanly.
 */
export async function fetchCarParkFeed(): Promise<CarParkFetchResult> {
  try {
    const res = await fetch('/api/carparks');
    if (!res.ok) {
      const payload = (await res.json().catch(() => null)) as CarParkFetchResult | null;
      if (payload?.carParks) {
        return payload;
      }
      throw new Error(`HTTP ${res.status}`);
    }
    const data = (await res.json()) as CarParkFetchResult;
    return data;
  } catch {
    return {
      source: 'preview',
      configured: false,
      lastUpdated: new Date().toISOString(),
      carParks: MOCK_CAR_PARKS.map((cp) => ({
        ...cp,
        lots: {
          C: { ...cp.lots.C },
          ...(cp.lots.Y ? { Y: { ...cp.lots.Y } } : {}),
          ...(cp.lots.H ? { H: { ...cp.lots.H } } : {}),
        },
      })),
    };
  }
}

export function attachPostalDistance(
  carParks: CarPark[],
  postalCode: string
): CarParkWithDistance[] {
  const lookup = resolvePostalCode(postalCode, carParks);
  if (!lookup) {
    return carParks.map((cp) => ({ ...cp, distanceKm: null }));
  }

  return carParks
    .map((cp) => ({
      ...cp,
      distanceKm: calculateHaversineKm(lookup.lat, lookup.lng, cp.lat, cp.lng),
    }))
    .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
}

export function simulateLotDelta(carParks: CarPark[]): CarPark[] {
  const nowLabel = new Date().toLocaleTimeString('en-SG', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return carParks.map((cp) => {
    const delta = Math.floor(Math.random() * 9) - 4;
    const nextCarAvailable = Math.max(
      0,
      Math.min(cp.lots.C.total, cp.lots.C.available + delta)
    );

    const yDelta = Math.floor(Math.random() * 5) - 2;
    const nextY = cp.lots.Y
      ? {
          ...cp.lots.Y,
          available: Math.max(0, Math.min(cp.lots.Y.total, cp.lots.Y.available + yDelta)),
        }
      : undefined;

    return {
      ...cp,
      lots: {
        ...cp.lots,
        C: { ...cp.lots.C, available: nextCarAvailable },
        ...(nextY ? { Y: nextY } : {}),
      },
      lastUpdated: nowLabel,
    };
  });
}

export function getAvailabilityStatus(
  available: number,
  total: number
): AvailabilityStatus {
  if (available <= 0) return 'full';
  const ratio = total > 0 ? available / total : 0;
  if (available < 20 || ratio < 0.1) return 'limited';
  return 'available';
}

export function getAvailabilityLabel(status: AvailabilityStatus, available: number): string {
  if (available <= 0) return 'Full';
  if (status === 'limited') return 'Limited';
  return 'Available';
}

export function getLotsForVehicle(cp: CarPark, vehicleType: VehicleLotType) {
  return cp.lots[vehicleType] ?? null;
}
