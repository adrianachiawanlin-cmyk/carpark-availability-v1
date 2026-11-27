import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { MOCK_CAR_PARKS } from './src/data/mockCarParks.ts';
import type { CarPark, CarParkCategory, CarParkLots } from './src/types/carpark.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const LTA_ENDPOINT = 'https://datamall2.mytransport.sg/ltaodataservice/CarParkAvailabilityv2';

interface LtaRawRecord {
  CarParkID: string;
  Area: string;
  Development: string;
  Location: string; // "lat lng"
  AvailableLots: number;
  LotType: 'C' | 'Y' | 'H' | string;
  Agency: 'HDB' | 'URA' | 'LTA' | string;
}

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

async function fetchLtaDataMall(apiKey: string): Promise<CarPark[]> {
  const allRows: LtaRawRecord[] = [];
  let skip = 0;
  const maxPages = 6; // Up to 3,000 records cleanly

  for (let page = 0; page < maxPages; page += 1) {
    const url = `${LTA_ENDPOINT}?$skip=${skip}`;
    const response = await fetch(url, {
      headers: {
        AccountKey: apiKey,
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

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/carparks', async (_req, res) => {
    const apiKey = (process.env.LTA_DATAMALL_API_KEY || '').trim();
    const isConfigured = Boolean(apiKey && apiKey !== 'MY_LTA_DATAMALL_API_KEY');

    if (!isConfigured) {
      res.json({
        source: 'preview',
        configured: false,
        lastUpdated: new Date().toISOString(),
        carParks: MOCK_CAR_PARKS,
      });
      return;
    }

    try {
      const carParks = await fetchLtaDataMall(apiKey);
      res.json({
        source: 'lta-datamall',
        configured: true,
        lastUpdated: new Date().toISOString(),
        carParks: carParks.length > 0 ? carParks : MOCK_CAR_PARKS,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Upstream LTA error';
      res.status(502).json({
        source: 'fallback',
        configured: true,
        error: message,
        lastUpdated: new Date().toISOString(),
        carParks: MOCK_CAR_PARKS,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ParkSG server listening on http://localhost:${PORT}`);
  });
}

startServer();
