import { MOCK_CAR_PARKS } from '../src/data/mockCarParks.ts';
import type { CarPark, CarParkCategory, CarParkLots } from '../src/types/carpark.ts';
import type { ServerlessRequest, ServerlessResponse } from './health.ts';

const LTA_CARPARK_ENDPOINT =
  'https://datamall2.mytransport.sg/ltaodataservice/CarParkAvailabilityv2';
const REFRESH_INTERVAL_MS = 20_000;

interface LtaRawRecord {
  CarParkID: string;
  Area: string;
  Development: string;
  Location: string; // "lat lng"
  AvailableLots: number;
  LotType: 'C' | 'Y' | 'H' | string;
  Agency: 'HDB' | 'URA' | 'LTA' | string;
}

interface CachedSnapshot {
  fetchedAt: number;
  lastUpdated: string;
  carParks: CarPark[];
}

let cachedSnapshot: CachedSnapshot | null = null;

function inferCategory(agency: string, development: string): CarParkCategory {
  if (agency === 'HDB') return 'HDB';
  if (agency === 'URA') return 'URA';
  const lower = development.toLowerCase();
  if (
    lower.includes('mall') ||
    lower.includes('plaza') ||
    lower.includes('ion') ||
    lower.includes('vivocity') ||
    lower.includes('suntec') ||
    lower.includes('jewel') ||
    lower.includes('nex') ||
    lower.includes('jem') ||
    lower.includes('westgate') ||
    lower.includes('parkway') ||
    lower.includes('junction') ||
    lower.includes('point') ||
    lower.includes('city')
  ) {
    return 'Mall';
  }
  return 'Development';
}

function mapLtaRecordsToCarParks(records: LtaRawRecord[]): CarPark[] {
  const byCode = new Map<string, CarPark>();
  const seedByCode = new Map(MOCK_CAR_PARKS.map((cp) => [cp.code.toUpperCase(), cp]));
  const nowLabel = new Date().toLocaleTimeString('en-SG', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  for (const row of records) {
    const code = (row.CarParkID || '').trim();
    if (!code) continue;

    const [latStr, lngStr] = (row.Location || '').trim().split(/\s+/);
    const lat = Number(latStr);
    const lng = Number(lngStr);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat === 0 || lng === 0) {
      continue;
    }

    const existing = byCode.get(code);
    const seed = seedByCode.get(code.toUpperCase());
    const available = Math.max(0, Number(row.AvailableLots) || 0);

    if (!existing) {
      const category = seed?.category ?? inferCategory(row.Agency, row.Development || '');
      const agencySource =
        row.Agency === 'HDB' || row.Agency === 'URA' || row.Agency === 'LTA'
          ? row.Agency
          : 'Private';

      const lots: CarParkLots = {
        C: {
          available: row.LotType === 'C' ? available : seed?.lots.C.available ?? 0,
          total: seed?.lots.C.total ?? Math.max(available, 100),
        },
        ...(row.LotType === 'Y' || seed?.lots.Y
          ? {
              Y: {
                available: row.LotType === 'Y' ? available : seed?.lots.Y?.available ?? 0,
                total: seed?.lots.Y?.total ?? Math.max(available, 30),
              },
            }
          : {}),
        ...(row.LotType === 'H' || seed?.lots.H
          ? {
              H: {
                available: row.LotType === 'H' ? available : seed?.lots.H?.available ?? 0,
                total: seed?.lots.H?.total ?? Math.max(available, 15),
              },
            }
          : {}),
      };

      byCode.set(code, {
        id: seed?.id ?? `lta-${code.toLowerCase()}`,
        code,
        name: seed?.name ?? (row.Development?.trim() || `Car Park ${code}`),
        category,
        agencySource,
        address: seed?.address ?? (row.Area ? `${row.Area}, Singapore` : row.Development || code),
        postalCode: seed?.postalCode ?? '000000',
        district: seed?.district ?? (row.Area || 'SG'),
        planningArea: seed?.planningArea ?? (row.Area || 'Singapore'),
        lat,
        lng,
        lots,
        rates: seed?.rates ?? {
          weekdayDay: agencySource === 'HDB' ? '$0.60 / 30 min' : '$1.20 / 30 min',
          weekdayEvening: agencySource === 'HDB' ? '$0.60 / 30 min' : 'Standard evening tariff',
          weekendPublicHoliday: agencySource === 'HDB' ? '$0.60 / 30 min' : 'Standard weekend tariff',
          hourlyEstimateSgd: agencySource === 'HDB' ? 1.2 : 2.4,
          gracePeriodMinutes: 10,
        },
        carParkType: seed?.carParkType ?? 'Multi-Storey',
        parkingSystem: seed?.parkingSystem ?? 'Electronic EPS',
        heightLimitMeters: seed?.heightLimitMeters ?? 2.1,
        evChargers: seed?.evChargers ?? 0,
        nightParking: seed?.nightParking ?? agencySource === 'HDB',
        lastUpdated: nowLabel,
      });
    } else {
      if (row.LotType === 'C') {
        existing.lots.C = {
          available,
          total: Math.max(existing.lots.C.total, available),
        };
      } else if (row.LotType === 'Y') {
        existing.lots.Y = {
          available,
          total: Math.max(existing.lots.Y?.total ?? 0, available),
        };
      } else if (row.LotType === 'H') {
        existing.lots.H = {
          available,
          total: Math.max(existing.lots.H?.total ?? 0, available),
        };
      }
    }
  }

  return Array.from(byCode.values());
}

async function fetchLtaDataMall(accountKey: string): Promise<CarPark[]> {
  const allRows: LtaRawRecord[] = [];
  let skip = 0;
  const maxPages = 8; // Up to 4,000 car park rows across Singapore

  for (let page = 0; page < maxPages; page += 1) {
    const url = `${LTA_CARPARK_ENDPOINT}?$skip=${skip}`;
    const response = await fetch(url, {
      headers: {
        AccountKey: accountKey,
        accept: 'application/json',
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      throw new Error(`LTA DataMall responded with HTTP ${response.status}`);
    }

    const payload = (await response.json()) as { value?: LtaRawRecord[] };
    const batch = Array.isArray(payload.value) ? payload.value : [];
    allRows.push(...batch);
    if (batch.length < 500) break;
    skip += 500;
  }

  return mapLtaRecordsToCarParks(allRows);
}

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
      refreshIntervalSeconds: 20,
      lastUpdated: new Date().toISOString(),
      carParks: MOCK_CAR_PARKS,
    });
    return;
  }

  const now = Date.now();
  if (cachedSnapshot && now - cachedSnapshot.fetchedAt < REFRESH_INTERVAL_MS) {
    res.setHeader('Cache-Control', 's-maxage=20, stale-while-revalidate=10');
    res.status(200).json({
      source: 'lta-datamall',
      configured: true,
      cached: true,
      refreshIntervalSeconds: 20,
      lastUpdated: cachedSnapshot.lastUpdated,
      carParks: cachedSnapshot.carParks,
    });
    return;
  }

  try {
    const carParks = await fetchLtaDataMall(accountKey);
    const resolved = carParks.length > 0 ? carParks : MOCK_CAR_PARKS;
    const lastUpdated = new Date().toISOString();

    cachedSnapshot = {
      fetchedAt: now,
      lastUpdated,
      carParks: resolved,
    };

    res.setHeader('Cache-Control', 's-maxage=20, stale-while-revalidate=10');
    res.status(200).json({
      source: 'lta-datamall',
      configured: true,
      cached: false,
      refreshIntervalSeconds: 20,
      lastUpdated,
      carParks: resolved,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Upstream LTA DataMall error';
    res.setHeader('Cache-Control', 'no-store');
    res.status(502).json({
      source: 'fallback',
      configured: true,
      error: message,
      refreshIntervalSeconds: 20,
      lastUpdated: new Date().toISOString(),
      carParks: cachedSnapshot?.carParks ?? MOCK_CAR_PARKS,
    });
  }
}
