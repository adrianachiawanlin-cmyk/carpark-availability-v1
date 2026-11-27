import type { ServerlessRequest, ServerlessResponse } from './health.ts';

const LTA_TRAFFIC_ENDPOINT =
  'https://datamall2.mytransport.sg/ltaodataservice/TrafficIncidents';
const CACHE_TTL_MS = 120_000; // LTA updates TrafficIncidents every 2 minutes

export interface TrafficIncident {
  id: string;
  type: string;
  latitude: number;
  longitude: number;
  message: string;
}

interface LtaTrafficRaw {
  Type?: string;
  Latitude?: number | string;
  Longitude?: number | string;
  Message?: string;
}

const PREVIEW_INCIDENTS: TrafficIncident[] = [
  {
    id: 'inc-preview-1',
    type: 'Accident',
    latitude: 1.3342,
    longitude: 103.8548,
    message: '(26/11)20:15 Accident on CTE (towards SLE) after Braddell Rd Exit.',
  },
  {
    id: 'inc-preview-2',
    type: 'Road Works',
    latitude: 1.3385,
    longitude: 103.7582,
    message: '(26/11)20:05 Roadworks on PIE (towards Tuas) after Toh Guan Rd.',
  },
  {
    id: 'inc-preview-3',
    type: 'Heavy Traffic',
    latitude: 1.2986,
    longitude: 103.8842,
    message: '(26/11)20:20 Heavy traffic on ECP (towards City) near Fort Rd.',
  },
  {
    id: 'inc-preview-4',
    type: 'Vehicle Breakdown',
    latitude: 1.2902,
    longitude: 103.7865,
    message: '(26/11)20:18 Vehicle breakdown on AYE (towards Tuas) at Buona Vista Exit.',
  },
];

let cachedIncidents: {
  fetchedAt: number;
  lastUpdated: string;
  incidents: TrafficIncident[];
} | null = null;

export default async function handler(
  req: ServerlessRequest,
  res: ServerlessResponse
): Promise<void> {
  if (req.method && req.method !== 'GET') {
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  const accountKey = (
    process.env.LTA_ACCOUNT_KEY ||
    process.env.LTA_DATAMALL_API_KEY ||
    ''
  ).trim();

  const isConfigured = Boolean(
    accountKey &&
      accountKey !== 'MY_LTA_ACCOUNT_KEY' &&
      accountKey !== 'MY_LTA_DATAMALL_API_KEY'
  );

  if (!isConfigured) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({
      source: 'preview',
      configured: false,
      endpoint: LTA_TRAFFIC_ENDPOINT,
      lastUpdated: new Date().toISOString(),
      incidents: PREVIEW_INCIDENTS,
    });
    return;
  }

  const now = Date.now();
  if (cachedIncidents && now - cachedIncidents.fetchedAt < CACHE_TTL_MS) {
    res.setHeader('Cache-Control', 's-maxage=120, stale-while-revalidate=30');
    res.status(200).json({
      source: 'lta-datamall',
      configured: true,
      cached: true,
      endpoint: LTA_TRAFFIC_ENDPOINT,
      lastUpdated: cachedIncidents.lastUpdated,
      incidents: cachedIncidents.incidents,
    });
    return;
  }

  try {
    const response = await fetch(LTA_TRAFFIC_ENDPOINT, {
      headers: {
        AccountKey: accountKey,
        accept: 'application/json',
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      throw new Error(`LTA TrafficIncidents responded with HTTP ${response.status}`);
    }

    const payload = (await response.json()) as { value?: LtaTrafficRaw[] };
    const rows = Array.isArray(payload.value) ? payload.value : [];

    const incidents: TrafficIncident[] = rows
      .map((row, idx) => {
        const lat = Number(row.Latitude);
        const lng = Number(row.Longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
        return {
          id: `inc-${idx}-${lat.toFixed(4)}-${lng.toFixed(4)}`,
          type: (row.Type || 'Misc').trim(),
          latitude: lat,
          longitude: lng,
          message: (row.Message || '').trim(),
        };
      })
      .filter((item): item is TrafficIncident => item !== null);

    const lastUpdated = new Date().toISOString();
    cachedIncidents = { fetchedAt: now, lastUpdated, incidents };

    res.setHeader('Cache-Control', 's-maxage=120, stale-while-revalidate=30');
    res.status(200).json({
      source: 'lta-datamall',
      configured: true,
      cached: false,
      endpoint: LTA_TRAFFIC_ENDPOINT,
      lastUpdated,
      incidents,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Upstream LTA TrafficIncidents error';
    res.setHeader('Cache-Control', 'no-store');
    res.status(502).json({
      source: 'fallback',
      configured: true,
      endpoint: LTA_TRAFFIC_ENDPOINT,
      error: message,
      lastUpdated: new Date().toISOString(),
      incidents: cachedIncidents?.incidents ?? PREVIEW_INCIDENTS,
    });
  }
}
