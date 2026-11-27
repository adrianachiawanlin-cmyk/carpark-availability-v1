import type { ServerlessRequest, ServerlessResponse } from './health.ts';

const LTA_TRAIN_ENDPOINT =
  'https://datamall2.mytransport.sg/ltaodataservice/TrainServiceAlerts';
const CACHE_TTL_MS = 60_000;

export interface TrainAffectedSegment {
  line: string;
  direction: string;
  stations: string;
  freePublicBus: string;
  freeMrtShuttle: string;
}

export interface TrainAlertMessage {
  content: string;
  createdDate: string;
}

export interface TrainServiceAlertData {
  status: 1 | 2;
  affectedSegments: TrainAffectedSegment[];
  messages: TrainAlertMessage[];
}

interface LtaTrainRaw {
  Status?: number;
  AffectedSegments?: {
    Line?: string;
    Direction?: string;
    Stations?: string;
    FreePublicBus?: string;
    FreeMRTShuttle?: string;
  }[];
  Message?: (string | { Content?: string; CreatedDate?: string })[];
}

const PREVIEW_TRAIN_ALERT: TrainServiceAlertData = {
  status: 1,
  affectedSegments: [],
  messages: [],
};

let cachedTrainAlert: {
  fetchedAt: number;
  lastUpdated: string;
  alert: TrainServiceAlertData;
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
      endpoint: LTA_TRAIN_ENDPOINT,
      lastUpdated: new Date().toISOString(),
      alert: PREVIEW_TRAIN_ALERT,
    });
    return;
  }

  const now = Date.now();
  if (cachedTrainAlert && now - cachedTrainAlert.fetchedAt < CACHE_TTL_MS) {
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=15');
    res.status(200).json({
      source: 'lta-datamall',
      configured: true,
      cached: true,
      endpoint: LTA_TRAIN_ENDPOINT,
      lastUpdated: cachedTrainAlert.lastUpdated,
      alert: cachedTrainAlert.alert,
    });
    return;
  }

  try {
    const response = await fetch(LTA_TRAIN_ENDPOINT, {
      headers: {
        AccountKey: accountKey,
        accept: 'application/json',
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      throw new Error(`LTA TrainServiceAlerts responded with HTTP ${response.status}`);
    }

    const payload = (await response.json()) as { value?: LtaTrainRaw };
    const val = payload.value ?? {};
    const status: 1 | 2 = val.Status === 2 ? 2 : 1;

    const affectedSegments: TrainAffectedSegment[] = Array.isArray(val.AffectedSegments)
      ? val.AffectedSegments.map((seg) => ({
          line: (seg.Line || '').trim(),
          direction: (seg.Direction || '').trim(),
          stations: (seg.Stations || '').trim(),
          freePublicBus: (seg.FreePublicBus || '').trim(),
          freeMrtShuttle: (seg.FreeMRTShuttle || '').trim(),
        }))
      : [];

    const messages: TrainAlertMessage[] = Array.isArray(val.Message)
      ? val.Message.map((m) =>
          typeof m === 'string'
            ? { content: m.trim(), createdDate: '' }
            : {
                content: (m.Content || '').trim(),
                createdDate: (m.CreatedDate || '').trim(),
              }
        ).filter((m) => m.content.length > 0)
      : [];

    const alert: TrainServiceAlertData = {
      status,
      affectedSegments,
      messages,
    };

    const lastUpdated = new Date().toISOString();
    cachedTrainAlert = { fetchedAt: now, lastUpdated, alert };

    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=15');
    res.status(200).json({
      source: 'lta-datamall',
      configured: true,
      cached: false,
      endpoint: LTA_TRAIN_ENDPOINT,
      lastUpdated,
      alert,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Upstream LTA TrainServiceAlerts error';
    res.setHeader('Cache-Control', 'no-store');
    res.status(502).json({
      source: 'fallback',
      configured: true,
      endpoint: LTA_TRAIN_ENDPOINT,
      error: message,
      lastUpdated: new Date().toISOString(),
      alert: cachedTrainAlert?.alert ?? PREVIEW_TRAIN_ALERT,
    });
  }
}
