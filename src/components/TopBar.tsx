import { ActiveView } from '../types/carpark';

interface TopBarProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  savedCount: number;
  incidentCount: number;
  hasTrainDisruption: boolean;
  isRefreshing: boolean;
  onRefreshLots: () => void;
}

export function TopBar({
  activeView,
  onSelectView,
  savedCount,
  incidentCount,
  hasTrainDisruption,
  isRefreshing,
  onRefreshLots,
}: TopBarProps) {
  const navItems: { id: ActiveView; label: string }[] = [
    { id: 'directory', label: 'Explore' },
    {
      id: 'traffic',
      label: hasTrainDisruption
        ? `Traffic & MRT (${incidentCount} · Alert)`
        : incidentCount > 0
          ? `Traffic & MRT (${incidentCount})`
          : 'Traffic & MRT',
    },
    { id: 'saved', label: savedCount > 0 ? `Saved (${savedCount})` : 'Saved' },
    { id: 'discussion', label: 'Discussion' },
    { id: 'api', label: 'LTA DataMall' },
  ];

  return (
    <header className="bg-white border-b border-slate-200 shrink-0 z-30">
      <div className="h-14 px-4 sm:px-6 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onSelectView('directory')}
          className="text-lg font-bold tracking-tight text-slate-900 font-display whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-900 rounded"
        >
          ParkSG
        </button>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-6 text-sm overflow-x-auto"
        >
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'border-slate-900 text-slate-900 font-semibold'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onRefreshLots}
            disabled={isRefreshing}
            className="px-3.5 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            {isRefreshing ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>
    </header>
  );
}
