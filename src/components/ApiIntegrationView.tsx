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
  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-xl font-bold text-slate-900">
          LTA DataMall Connection
        </h1>
        <p className="text-sm text-slate-600">
          The backend proxy at <span className="font-mono text-slate-800">/api/carparks</span> automatically switches from preview data to live LTA DataMall v2 lot counts once your API key is set on the server.
        </p>
      </div>

      <div className="border border-slate-200 rounded-xl divide-y divide-slate-200 bg-white">
        <div className="px-5 py-3.5 flex items-center justify-between text-sm">
          <span className="text-slate-500">Active Source</span>
          <span className="font-medium text-slate-900">
            {feedSource === 'lta-datamall'
              ? 'LTA DataMall v2 (Live)'
              : feedSource === 'fallback'
                ? 'Fallback Preview (Upstream Error)'
                : 'Preview Dataset'}
          </span>
        </div>
        <div className="px-5 py-3.5 flex items-center justify-between text-sm">
          <span className="text-slate-500">Server Secret</span>
          <span className="font-mono text-xs text-slate-800">
            {isConfigured ? 'LTA_DATAMALL_API_KEY configured' : 'LTA_DATAMALL_API_KEY not set'}
          </span>
        </div>
        <div className="px-5 py-3.5 flex items-center justify-between text-sm">
          <span className="text-slate-500">Endpoint</span>
          <span className="font-mono text-xs text-slate-700 truncate max-w-[320px]">
            datamall2.mytransport.sg/ltaodataservice/CarParkAvailabilityv2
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
          How to enable live data later
        </div>
        <p>
          1. Add <span className="font-mono text-slate-900">LTA_DATAMALL_API_KEY</span> in AI Studio Settings &rarr; Secrets (or <span className="font-mono text-slate-900">.env</span>).
        </p>
        <p>
          2. The Express proxy in <span className="font-mono text-slate-900">server.ts</span> passes it via the <span className="font-mono text-slate-900">AccountKey</span> header without exposing your key in the browser.
        </p>
        <p>
          3. Click <span className="font-medium text-slate-900">Refresh</span> in the top bar to pull live HDB, URA, and LTA mall availability.
        </p>
      </div>
    </div>
  );
}
