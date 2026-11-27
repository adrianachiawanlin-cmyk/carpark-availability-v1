import shp from 'shpjs';
import {
  ALLOWED_LTA_LAYER_IDS,
  FALLBACK_SINGAPORE_GEOJSON,
  type GeoJsonFeatureCollection,
  type LtaGeospatialLayerId,
} from '../src/data/singaporeGeoJsonFallback.ts';
import type { ServerlessRequest, ServerlessResponse } from './health.ts';

const LTA_GEOSPATIAL_ENDPOINT =
  'https://datamall2.mytransport.sg/ltaodataservice/GeospatialWholeIsland';
const LAYER_CACHE_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours for static GIS shapefiles

interface CachedLayer {
  fetchedAt: number;
  lastUpdated: string;
  geojson: GeoJsonFeatureCollection;
}

const layerCache = new Map<LtaGeospatialLayerId, CachedLayer>();

function parseLayerId(raw: unknown): LtaGeospatialLayerId {
  const candidate = typeof raw === 'string' ? raw.trim() : '';
  if (ALLOWED_LTA_LAYER_IDS.includes(candidate as LtaGeospatialLayerId)) {
    return candidate as LtaGeospatialLayerId;
  }
  return 'ParkingStandardsZone';
}

function isSafeRemoteHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export default async function handler(
  req: ServerlessRequest,
  res: ServerlessResponse
): Promise<void> {
  if (req.method && req.method !== 'GET') {
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  const layerId = parseLayerId(req.query?.id ?? req.query?.ID);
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
      layerId,
      endpoint: LTA_GEOSPATIAL_ENDPOINT,
      lastUpdated: new Date().toISOString(),
      geojson: FALLBACK_SINGAPORE_GEOJSON,
    });
    return;
  }

  const now = Date.now();
  const cached = layerCache.get(layerId);
  if (cached && now - cached.fetchedAt < LAYER_CACHE_TTL_MS) {
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=600');
    res.status(200).json({
      source: 'lta-geospatial',
      configured: true,
      cached: true,
      layerId,
      endpoint: LTA_GEOSPATIAL_ENDPOINT,
      lastUpdated: cached.lastUpdated,
      geojson: cached.geojson,
    });
    return;
  }

  try {
    const metaRes = await fetch(
      `${LTA_GEOSPATIAL_ENDPOINT}?ID=${encodeURIComponent(layerId)}`,
      {
        headers: {
          AccountKey: accountKey,
          accept: 'application/json',
        },
        signal: AbortSignal.timeout(10_000),
      }
    );

    if (!metaRes.ok) {
      throw new Error(`LTA GeospatialWholeIsland responded with HTTP ${metaRes.status}`);
    }

    const metaJson = (await metaRes.json()) as {
      Link?: string;
      value?: { Link?: string }[];
    };
    const zipLink =
      metaJson.Link || (Array.isArray(metaJson.value) ? metaJson.value[0]?.Link : undefined);

    if (!zipLink || !isSafeRemoteHttpsUrl(zipLink)) {
      throw new Error('Invalid or missing shapefile download link from LTA DataMall');
    }

    const zipRes = await fetch(zipLink, {
      signal: AbortSignal.timeout(20_000),
    });
    if (!zipRes.ok) {
      throw new Error(`Shapefile ZIP download failed with HTTP ${zipRes.status}`);
    }

    const zipBuffer = await zipRes.arrayBuffer();
    const parsed = await shp(zipBuffer);
    const collection: GeoJsonFeatureCollection = Array.isArray(parsed)
      ? {
          type: 'FeatureCollection',
          features: parsed.flatMap((c) => (c.features as GeoJsonFeatureCollection['features']) ?? []),
        }
      : (parsed as unknown as GeoJsonFeatureCollection);

    // Combine base Singapore coastline polygons + live LTA geospatial layer
    const combined: GeoJsonFeatureCollection = {
      type: 'FeatureCollection',
      features: [
        ...FALLBACK_SINGAPORE_GEOJSON.features.filter((f) => f.properties.kind === 'island'),
        ...(collection.features || []).slice(0, 2500),
      ],
    };

    const lastUpdated = new Date().toISOString();
    layerCache.set(layerId, {
      fetchedAt: now,
      lastUpdated,
      geojson: combined,
    });

    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=600');
    res.status(200).json({
      source: 'lta-geospatial',
      configured: true,
      cached: false,
      layerId,
      endpoint: LTA_GEOSPATIAL_ENDPOINT,
      lastUpdated,
      geojson: combined,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Upstream LTA GeospatialWholeIsland error';
    res.setHeader('Cache-Control', 'no-store');
    res.status(502).json({
      source: 'fallback',
      configured: true,
      layerId,
      endpoint: LTA_GEOSPATIAL_ENDPOINT,
      error: message,
      lastUpdated: new Date().toISOString(),
      geojson: cached?.geojson ?? FALLBACK_SINGAPORE_GEOJSON,
    });
  }
}
