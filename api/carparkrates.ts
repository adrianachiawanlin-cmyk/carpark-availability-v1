import type { ServerlessRequest, ServerlessResponse } from './health.ts';

const DATAGOV_RESOURCE_ID = 'd_9f6056bdb6b1dfba57f063593e4f34ae';
const DATAGOV_BASE_URL = 'https://data.gov.sg/api/action/datastore_search';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

export interface DataGovRateRecord {
  _id: number;
  carpark: string;
  category: string;
  weekdays_rate_1: string;
  weekdays_rate_2: string;
  saturday_rate: string;
  sunday_publicholiday_rate: string;
}

interface CachedRates {
  fetchedAt: number;
  records: DataGovRateRecord[];
}

let cachedAllRates: CachedRates | null = null;

async function fetchFromDataGov(query?: string): Promise<DataGovRateRecord[]> {
  let url = `${DATAGOV_BASE_URL}?resource_id=${DATAGOV_RESOURCE_ID}`;

  if (query) {
    const filters = {
      carpark: {
        type: 'ILIKE',
        value: query,
      },
    };
    url += `&filters=${encodeURIComponent(JSON.stringify(filters))}&limit=10`;
  } else {
    url += '&limit=500';
  }

  const response = await fetch(url, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    throw new Error(`Data.gov.sg responded with HTTP ${response.status}`);
  }

  const payload = (await response.json()) as {
    success?: boolean;
    result?: { records?: DataGovRateRecord[] };
  };

  if (!payload.success || !Array.isArray(payload.result?.records)) {
    return [];
  }

  return payload.result.records;
}

export async function getAllCachedDataGovRates(): Promise<DataGovRateRecord[]> {
  const now = Date.now();
  if (cachedAllRates && now - cachedAllRates.fetchedAt < CACHE_TTL_MS) {
    return cachedAllRates.records;
  }

  const records = await fetchFromDataGov();
  if (records.length > 0) {
    cachedAllRates = { fetchedAt: now, records };
  }
  return records;
}

export default async function handler(
  req: ServerlessRequest,
  res: ServerlessResponse
): Promise<void> {
  if (req.method && req.method !== 'GET') {
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  const rawQuery = typeof req.query?.q === 'string' ? req.query.q.trim().slice(0, 80) : '';

  try {
    if (rawQuery) {
      // Try full cached table first for fuzzy substring match (handles "ION Orchard" -> "ION Orchard" or partial words)
      const allRecords = await getAllCachedDataGovRates().catch(() => []);
      const normalizedQuery = rawQuery.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').trim();
      const tokens = normalizedQuery.split(/\s+/).filter((t) => t.length >= 3);

      let matches = allRecords.filter((rec) =>
        rec.carpark.toLowerCase().includes(normalizedQuery)
      );

      if (matches.length === 0 && tokens.length > 0) {
        matches = allRecords.filter((rec) => {
          const nameLower = rec.carpark.toLowerCase();
          return tokens.every((t) => nameLower.includes(t));
        });
      }

      if (matches.length === 0) {
        matches = await fetchFromDataGov(rawQuery);
      }

      res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=600');
      res.status(200).json({
        source: 'data.gov.sg',
        resourceId: DATAGOV_RESOURCE_ID,
        query: rawQuery,
        records: matches.slice(0, 10),
      });
      return;
    }

    const records = await getAllCachedDataGovRates();
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=600');
    res.status(200).json({
      source: 'data.gov.sg',
      resourceId: DATAGOV_RESOURCE_ID,
      total: records.length,
      records,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Data.gov.sg rate lookup failed';
    res.setHeader('Cache-Control', 'no-store');
    res.status(502).json({
      source: 'error',
      resourceId: DATAGOV_RESOURCE_ID,
      error: message,
      records: [],
    });
  }
}
