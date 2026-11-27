export interface ServerlessRequest {
  method?: string;
  query?: Record<string, unknown>;
}

export interface ServerlessResponse {
  status(code: number): ServerlessResponse;
  setHeader(name: string, value: string): ServerlessResponse | void;
  json(body: unknown): void;
}

const LTA_ENDPOINT =
  'https://datamall2.mytransport.sg/ltaodataservice/CarParkAvailabilityv2';

export default function handler(
  req: ServerlessRequest,
  res: ServerlessResponse
): void {
  if (req.method && req.method !== 'GET') {
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  const accountKey = (
    process.env.LTA_ACCOUNT_KEY ||
    process.env.LTA_DATAMALL_API_KEY ||
    ''
  ).trim();

  const ltaConfigured = Boolean(
    accountKey &&
      accountKey !== 'MY_LTA_ACCOUNT_KEY' &&
      accountKey !== 'MY_LTA_DATAMALL_API_KEY'
  );

  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    status: 'ok',
    service: 'ParkSG LTA DataMall Connector',
    ltaConfigured,
    endpoint: LTA_ENDPOINT,
    refreshIntervalSeconds: 20,
    timestamp: new Date().toISOString(),
  });
}
