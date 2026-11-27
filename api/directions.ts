import type { ServerlessRequest, ServerlessResponse } from './health.ts';

interface RouteStep {
  instruction: string;
  distanceMeters: number;
}

function isWithinSingaporeBounds(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= 1.1 &&
    lat <= 1.55 &&
    lng >= 103.5 &&
    lng <= 104.2
  );
}

function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default async function handler(
  req: ServerlessRequest,
  res: ServerlessResponse
): Promise<void> {
  if (req.method && req.method !== 'GET') {
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  const fromLat = Number(req.query?.fromLat);
  const fromLng = Number(req.query?.fromLng);
  const toLat = Number(req.query?.toLat);
  const toLng = Number(req.query?.toLng);

  if (
    !isWithinSingaporeBounds(fromLat, fromLng) ||
    !isWithinSingaporeBounds(toLat, toLng)
  ) {
    res.status(400).json({ error: 'Coordinates must be valid Singapore locations' });
    return;
  }

  try {
    const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson&steps=true`;
    const response = await fetch(osrmUrl, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(6000),
    });

    if (!response.ok) {
      throw new Error(`Routing service responded with HTTP ${response.status}`);
    }

    const payload = (await response.json()) as {
      code?: string;
      routes?: {
        distance: number;
        duration: number;
        geometry?: { coordinates?: [number, number][] };
        legs?: {
          steps?: {
            name?: string;
            distance: number;
            maneuver?: { type?: string; modifier?: string };
          }[];
        }[];
      }[];
    };

    const route = payload.routes?.[0];
    if (!route || !route.geometry?.coordinates) {
      throw new Error('No driving route returned');
    }

    const coordinates: [number, number][] = route.geometry.coordinates.map(
      ([lng, lat]) => [lat, lng]
    );

    const rawSteps = route.legs?.[0]?.steps ?? [];
    const steps: RouteStep[] = rawSteps
      .map((s) => {
        const action = s.maneuver?.type === 'arrive'
          ? 'Arrive at car park'
          : s.maneuver?.type === 'depart'
            ? `Head onto ${s.name || 'road'}`
            : `${s.maneuver?.modifier ? `${s.maneuver.modifier} ` : ''}onto ${s.name || 'road'}`.trim();
        return {
          instruction: action.charAt(0).toUpperCase() + action.slice(1),
          distanceMeters: Math.round(s.distance),
        };
      })
      .filter((s) => s.distanceMeters > 0 || s.instruction.startsWith('Arrive'));

    res.setHeader('Cache-Control', 's-maxage=300');
    res.status(200).json({
      source: 'osrm',
      distanceKm: Math.round((route.distance / 1000) * 100) / 100,
      durationMinutes: Math.max(1, Math.round(route.duration / 60)),
      coordinates,
      steps,
    });
  } catch {
    const meters = haversineMeters(fromLat, fromLng, toLat, toLng);
    const estKm = Math.round((meters / 1000) * 100) / 100;
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({
      source: 'direct',
      distanceKm: estKm,
      durationMinutes: Math.max(1, Math.round((estKm / 30) * 60)),
      coordinates: [
        [fromLat, fromLng],
        [toLat, toLng],
      ],
      steps: [
        {
          instruction: 'Direct route preview (open Google Maps for turn-by-turn navigation)',
          distanceMeters: Math.round(meters),
        },
      ],
    });
  }
}
