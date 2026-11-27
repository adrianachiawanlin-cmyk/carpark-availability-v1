import { useMemo, useState } from 'react';
import { TrafficIncident, TrainServiceAlertData } from '../types/carpark';
import { SingaporeMap } from './SingaporeMap';

interface TrafficAndTrainViewProps {
  incidents: TrafficIncident[];
  trainAlert: TrainServiceAlertData;
  lastSyncedAt: string;
}

export function TrafficAndTrainView({
  incidents,
  trainAlert,
  lastSyncedAt,
}: TrafficAndTrainViewProps) {
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);

  const incidentTypes = useMemo(() => {
    const types = Array.from(new Set(incidents.map((i) => i.type)));
    return ['All', ...types];
  }, [incidents]);

  const filteredIncidents = useMemo(() => {
    if (typeFilter === 'All') return incidents;
    return incidents.filter((i) => i.type === typeFilter);
  }, [incidents, typeFilter]);

  const isDisrupted = trainAlert.status === 2;

  return (
    <main className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
      {/* Left Pane: MRT Service Status + Road Traffic Incidents */}
      <aside className="w-full lg:w-[420px] xl:w-[440px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col lg:h-full overflow-hidden">
        {/* Train Service Alerts Section */}
        <div className="p-4 border-b border-slate-200 space-y-2.5 shrink-0">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-slate-900">
              MRT &amp; LRT Train Service Alerts
            </h2>
            <span
              className={`text-xs font-medium ${
                isDisrupted ? 'text-red-700' : 'text-emerald-700'
              }`}
            >
              {isDisrupted ? 'Service Disruption' : 'Normal Service'}
            </span>
          </div>

          {isDisrupted ? (
            <div className="space-y-2 text-xs">
              {trainAlert.affectedSegments.map((seg, idx) => (
                <div
                  key={idx}
                  className="p-2.5 bg-red-50 border border-red-200 rounded-lg space-y-1 text-red-900"
                >
                  <div className="font-semibold">
                    {seg.line} {seg.direction ? `· ${seg.direction}` : ''}
                  </div>
                  {seg.stations && <div>Stations: {seg.stations}</div>}
                  {seg.freePublicBus && <div>Free Bus: {seg.freePublicBus}</div>}
                  {seg.freeMrtShuttle && <div>MRT Shuttle: {seg.freeMrtShuttle}</div>}
                </div>
              ))}
              {trainAlert.messages.map((msg, idx) => (
                <p key={idx} className="text-slate-700 leading-relaxed">
                  {msg.content}
                </p>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              All MRT and LRT lines are operating normally. Synced {lastSyncedAt}.
            </p>
          )}
        </div>

        {/* Traffic Incident Filter Bar */}
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0">
          <span className="text-xs font-semibold text-slate-900">
            Road Traffic Incidents ({filteredIncidents.length})
          </span>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter traffic incidents by type"
            className="text-xs text-slate-700 bg-transparent border border-slate-200 rounded-md px-2 py-1 focus:border-slate-900 focus:outline-none"
          >
            {incidentTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        {/* Incident List */}
        <div className="flex-1 overflow-y-auto">
          {filteredIncidents.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No active road traffic incidents reported.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {filteredIncidents.map((inc) => {
                const isSelected = inc.id === selectedIncidentId;
                const typeColor =
                  inc.type === 'Accident' || inc.type === 'Road Block'
                    ? 'text-red-700'
                    : inc.type === 'Vehicle Breakdown' || inc.type === 'Obstacle'
                      ? 'text-amber-700'
                      : 'text-slate-700';

                return (
                  <li key={inc.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedIncidentId(inc.id)}
                      className={`w-full px-4 py-3 text-left transition-colors space-y-1 ${
                        isSelected ? 'bg-slate-100/90' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className={`font-semibold ${typeColor}`}>{inc.type}</span>
                        <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                          {inc.latitude.toFixed(4)}, {inc.longitude.toFixed(4)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">
                        {inc.message}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>

      {/* Right Pane: Folium/Leaflet Map Showing Traffic Incidents */}
      <div className="relative flex-1 min-h-[340px] h-full">
        <SingaporeMap
          carParks={[]}
          selectedCarParkId={null}
          onSelectCarPark={() => {}}
          postalLookup={null}
          vehicleType="C"
          activeRoute={null}
          trafficIncidents={filteredIncidents}
          showTrafficIncidents={true}
          selectedIncidentId={selectedIncidentId}
          onSelectIncident={setSelectedIncidentId}
        />
      </div>
    </main>
  );
}
