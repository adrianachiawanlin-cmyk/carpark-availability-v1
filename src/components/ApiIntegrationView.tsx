import { useEffect, useState } from 'react';
import { ApiHealthStatus, fetchHealthStatus } from '../services/carParkService';

interface ApiIntegrationViewProps {
  feedSource: 'lta-datamall' | 'preview' | 'fallback';
  isConfigured: boolean;
  lastSyncedAt: string;
  errorMessage?: string;
}

export function ApiIntegrationView({
  feedSource,
  isConfigured,
  lastSyncedAt,
  errorMessage,
}: ApiIntegrationViewProps) {
  const [health, setHealth] = useState<ApiHealthStatus | null>(null);

  useEffect(() => {
    let active = true;
    fetchHealthStatus().then((data) => {
      if (active) setHealth(data);
    });
    return () => {
      active = false;
    };
  }, [lastSyncedAt]);

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-xl font-bold text-slate-900">
          LTA DataMall Connection
        </h1>
        <p className="text-sm text-slate-600">
          Serverless endpoints <span className="font-mono text-slate-800">/api/health</span> and{' '}
          <span className="font-mono text-slate-800">/api/carparkavailable</span> pull LTA DataMall car park availability every 20 seconds once your key is set.
        </p>
      </div>

      <div className="border border-slate-200 rounded-xl divide-y divide-slate-200 bg-white">
        <div className="px-5 py-3.5 flex items-center justify-between text-sm">
          <span className="text-slate-500">Health Check (/api/health)</span>
          <span className="font-mono text-xs text-slate-900">
            {health ? `${health.status.toUpperCase()} · ${health.refreshIntervalSeconds}s cache` : 'Checking...'}
          </span>
        </div>
        <div className="px-5 py-3.5 flex items-center justify-between text-sm">
          <span className="text-slate-500">Active Source</span>
          <span className="font-medium text-slate-900">
            {feedSource === 'lta-datamall'
              ? 'LTA DataMall (Live)'
              : feedSource === 'fallback'
                ? 'Fallback Preview (Upstream Error)'
                : 'Preview Dataset'}
          </span>
        </div>
        <div className="px-5 py-3.5 flex items-center justify-between text-sm">
          <span className="text-slate-500">Server Secret</span>
          <span className="font-mono text-xs text-slate-800">
            {isConfigured ? 'LTA_ACCOUNT_KEY configured' : 'LTA_ACCOUNT_KEY not set'}
          </span>
        </div>
        <div className="px-5 py-3.5 flex items-center justify-between text-sm">
          <span className="text-slate-500">Carpark Lots Endpoint</span>
          <span className="font-mono text-xs text-slate-700 truncate max-w-[340px]">
            datamall2.mytransport.sg/ltaodataservice/CarParkAvailabilityv2
          </span>
        </div>
        <div className="px-5 py-3.5 flex items-center justify-between text-sm">
          <span className="text-slate-500">Traffic Incidents Endpoint</span>
          <span className="font-mono text-xs text-slate-700 truncate max-w-[340px]">
            datamall2.mytransport.sg/ltaodataservice/TrafficIncidents
          </span>
        </div>
        <div className="px-5 py-3.5 flex items-center justify-between text-sm">
          <span className="text-slate-500">Train Alerts Endpoint</span>
          <span className="font-mono text-xs text-slate-700 truncate max-w-[340px]">
            datamall2.mytransport.sg/ltaodataservice/TrainServiceAlerts
          </span>
        </div>
        <div className="px-5 py-3.5 flex items-center justify-between text-sm">
          <span className="text-slate-500">Last Sync</span>
          <span className="font-mono text-xs tabular-nums text-slate-700">
            {lastSyncedAt}
          </span>
        </div>
      </div>

      {errorMessage && (
        <div className="p-4 border border-red-200 bg-red-50 rounded-xl text-xs text-red-800">
          Upstream message: {errorMessage}
        </div>
      )}

      <div className="border border-slate-200 rounded-xl p-5 bg-slate-50 space-y-2 text-xs text-slate-600">
        <div className="font-semibold text-slate-900 text-sm">
          Manual Key Setup
        </div>
        <p>
          1. Set <span className="font-mono text-slate-900">LTA_ACCOUNT_KEY</span> in AI Studio Settings &rarr; Secrets (or <span className="font-mono text-slate-900">.env</span>).
        </p>
        <p>
          2. <span className="font-mono text-slate-900">/api/carparkavailable.ts</span>, <span className="font-mono text-slate-900">/api/trafficincidents.ts</span>, and <span className="font-mono text-slate-900">/api/trainalerts.ts</span> send <span className="font-mono text-slate-900">AccountKey: &lt;LTA_ACCOUNT_KEY&gt;</span> server-side.
        </p>
      </div>
    </div>
  );
}
