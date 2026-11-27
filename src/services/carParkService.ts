import { MOCK_CAR_PARKS } from '../data/mockCarParks';
import {
  FALLBACK_SINGAPORE_GEOJSON,
  type GeoJsonFeatureCollection,
  type LtaGeospatialLayerId,
} from '../data/singaporeGeoJsonFallback';
import { calculateHaversineKm, resolvePostalCode } from '../data/singaporePostalSectors';
import {
  AvailabilityStatus,
  CarPark,
  CarParkWithDistance,
  DataGovRateInfo,
  DirectionsStep,
  TrafficIncident,
  TrainServiceAlertData,
  VehicleLotType,
} from '../types/carpark';

export interface CarParkFetchResult {
  source: 'lta-datamall' | 'preview' | 'fallback';
  configured: boolean;
  lastUpdated: string;
  carParks: CarPark[];
  error?: string;
}

export interface ApiHealthStatus {
  status: string;
  service: string;
  ltaConfigured: boolean;
  endpoint: string;
  refreshIntervalSeconds: number;
  timestamp: string;
}

export interface GeospatialLayerResponse {
  source: 'lta-geospatial' | 'preview' | 'fallback';
  configured: boolean;
  layerId: LtaGeospatialLayerId;
  endpoint: string;
  lastUpdated: string;
  geojson: GeoJsonFeatureCollection;
  error?: string;
}

/**
 * Fetches Singapore GeoJSON vector geometry from `/api/geospatial`
 * (backed by LTA DataMall `GeospatialWholeIsland`).
 */
export async function fetchGeospatialLayer(
  layerId: LtaGeospatialLayerId
): Promise<GeospatialLayerResponse> {
  try {
    const res = await fetch(`/api/geospatial?id=${encodeURIComponent(layerId)}`);
    if (!res.ok) {
      const payload = (await res.json().catch(() => null)) as GeospatialLayerResponse | null;
      if (payload?.geojson) return payload;
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as GeospatialLayerResponse;
  } catch {
    return {
      source: 'preview',
      configured: false,
      layerId,
      endpoint: 'https://datamall2.mytransport.sg/ltaodataservice/GeospatialWholeIsland',
      lastUpdated: new Date().toISOString(),
      geojson: FALLBACK_SINGAPORE_GEOJSON,
    };
  }
}

/**
 * Checks `/api/health` for server & LTA AccountKey configuration status.
 */
export async function fetchHealthStatus(): Promise<ApiHealthStatus | null> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) return null;
    return (await res.json()) as ApiHealthStatus;
  } catch {
    return null;
  }
}

/**
 * Fetches Singapore car park availability from `/api/carparkavailable`.
 * When `LTA_ACCOUNT_KEY` is configured on the server, live LTA DataMall
 * records (20s refresh) are returned; otherwise it falls back to preview data.
 */
export async function fetchCarParkRates(
  carParkName: string
): Promise<DataGovRateInfo | null> {
  try {
    const res = await fetch(`/api/carparkrates?q=${encodeURIComponent(carParkName)}`);
    if (!res.ok) return null;
    const data = (await res.json()) as { records?: DataGovRateInfo[] };
    return data.records?.[0] ?? null;
  } catch {
    return null;
  }
}

export async function fetchDirections(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number
): Promise<{
  source: 'osrm' | 'direct';
  distanceKm: number;
  durationMinutes: number;
  coordinates: [number, number][];
  steps: DirectionsStep[];
} | null> {
  try {
    const params = new URLSearchParams({
      fromLat: String(fromLat),
      fromLng: String(fromLng),
      toLat: String(toLat),
      toLng: String(toLng),
    });
    const res = await fetch(`/api/directions?${params.toString()}`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchTrafficIncidents(): Promise<{
  source: 'lta-datamall' | 'preview' | 'fallback';
  configured: boolean;
  incidents: TrafficIncident[];
  lastUpdated: string;
}> {
  try {
    const res = await fetch('/api/trafficincidents');
    const data = await res.json();
    return {
      source: data.source ?? 'preview',
      configured: Boolean(data.configured),
      incidents: Array.isArray(data.incidents) ? data.incidents : [],
      lastUpdated: data.lastUpdated ?? new Date().toISOString(),
    };
  } catch {
    return {
      source: 'preview',
      configured: false,
      incidents: [],
      lastUpdated: new Date().toISOString(),
    };
  }
}

export async function fetchTrainServiceAlerts(): Promise<{
  source: 'lta-datamall' | 'preview' | 'fallback';
  configured: boolean;
  alert: TrainServiceAlertData;
  lastUpdated: string;
}> {
  try {
    const res = await fetch('/api/trainalerts');
    const data = await res.json();
    return {
      source: data.source ?? 'preview',
      configured: Boolean(data.configured),
      alert: data.alert ?? { status: 1, affectedSegments: [], messages: [] },
      lastUpdated: data.lastUpdated ?? new Date().toISOString(),
    };
  } catch {
    return {
      source: 'preview',
      configured: false,
      alert: { status: 1, affectedSegments: [], messages: [] },
      lastUpdated: new Date().toISOString(),
    };
  }
}

export async function fetchCarParkFeed(): Promise<CarParkFetchResult> {
  try {
    const res = await fetch('/api/carparkavailable');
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
