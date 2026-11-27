import { Search, X } from 'lucide-react';
import {
  getAvailabilityLabel,
  getAvailabilityStatus,
  getLotsForVehicle,
} from '../services/carParkService';
import {
  CarParkCategory,
  CarParkWithDistance,
  PostalLookupResult,
  VehicleLotType,
} from '../types/carpark';

interface MinimalDirectoryProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  postalLookup: PostalLookupResult | null;
  categoryFilter: 'All' | CarParkCategory;
  onCategoryChange: (cat: 'All' | CarParkCategory) => void;
  vehicleType: VehicleLotType;
  onVehicleTypeChange: (vt: VehicleLotType) => void;
  carParks: CarParkWithDistance[];
  selectedCarParkId: string | null;
  onSelectCarPark: (id: string) => void;
  onResetFilters: () => void;
  isLoading: boolean;
  isSavedView: boolean;
  hasActiveSearch: boolean;
}

const CATEGORIES: { id: 'All' | CarParkCategory; label: string }[] = [
  { id: 'All', label: 'All' },
  { id: 'Mall', label: 'Mall' },
  { id: 'HDB', label: 'HDB' },
  { id: 'URA', label: 'URA' },
  { id: 'Development', label: 'Dev' },
];

const EXAMPLE_QUERIES = [
  { query: '238801', label: '238801 Orchard' },
  { query: '018956', label: '018956 Marina Bay' },
  { query: '529510', label: '529510 Tampines' },
  { query: 'TP25', label: 'TP25 Toa Payoh' },
];

export function MinimalDirectory({
  searchQuery,
  onSearchChange,
  postalLookup,
  categoryFilter,
  onCategoryChange,
  vehicleType,
  onVehicleTypeChange,
  carParks,
  selectedCarParkId,
  onSelectCarPark,
  onResetFilters,
  isLoading,
  isSavedView,
  hasActiveSearch,
}: MinimalDirectoryProps) {
  return (
    <aside className="w-full lg:w-[400px] xl:w-[430px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col lg:h-full overflow-hidden">
      {/* Minimalist Search & Filter Header */}
      <div className="p-4 space-y-3 border-b border-slate-100 shrink-0">
        <div className="relative">
          <Search
            aria-hidden="true"
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Postal code (e.g. 238801), mall, HDB, or URA"
            aria-label="Search by Singapore postal code, car park name, or code"
            className="w-full h-10 pl-9 pr-8 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-slate-900 focus:outline-none transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Single-line category tabs + vehicle selector */}
        <div className="flex items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label="Category filter"
            className="flex items-center gap-3 text-xs overflow-x-auto"
          >
            {CATEGORIES.map((cat) => {
              const isActive = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  onClick={() => onCategoryChange(cat.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-slate-900 text-slate-900 font-semibold'
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <select
            value={vehicleType}
            onChange={(e) => onVehicleTypeChange(e.target.value as VehicleLotType)}
            aria-label="Vehicle lot type"
            className="text-xs font-medium text-slate-700 bg-transparent border border-slate-200 rounded-md px-2 py-1 focus:border-slate-900 focus:outline-none shrink-0"
          >
            <option value="C">Car</option>
            <option value="Y">Motorcycle</option>
            <option value="H">Heavy</option>
          </select>
        </div>

        {/* Quiet postal sector feedback */}
        {postalLookup && (
          <div className="text-xs text-slate-500 flex items-center gap-1.5 pt-0.5">
            <span className="font-mono font-medium text-slate-900 tabular-nums">
              S({postalLookup.postalCode})
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{postalLookup.sectorInfo.areaName}</span>
            <span aria-hidden="true">·</span>
            <span>{carParks.length} nearby</span>
          </div>
        )}
      </div>

      {/* Scrollable Minimalist List */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="p-4 space-y-3">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="h-12 bg-slate-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : !isSavedView && !hasActiveSearch ? (
          <div className="p-8 space-y-4">
            <div className="space-y-1.5">
              <p className="text-sm font-medium text-slate-900">
                Search Singapore car parks
              </p>
              <p className="text-xs text-slate-500 leading-relaxed">
                Enter a 6-digit postal code to find nearby lots within 3 km, or search by mall, HDB block, or URA car park name.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {EXAMPLE_QUERIES.map((ex) => (
                <button
                  key={ex.query}
                  type="button"
                  onClick={() => onSearchChange(ex.query)}
                  className="px-2.5 py-1 text-xs text-slate-600 bg-slate-50 hover:bg-slate-100 hover:text-slate-900 border border-slate-200 rounded-md transition-colors"
                >
                  {ex.label}
                </button>
              ))}
            </div>
          </div>
        ) : carParks.length === 0 ? (
          <div className="p-8 text-center space-y-2.5">
            <p className="text-sm font-medium text-slate-900">
              {isSavedView ? 'No saved car parks' : 'No matching car parks'}
            </p>
            <p className="text-xs text-slate-500">
              {isSavedView
                ? 'Select any car park on the map and tap Save to keep it here.'
                : 'Try another 6-digit Singapore postal code or reset filters.'}
            </p>
            {!isSavedView && (
              <button
                type="button"
                onClick={onResetFilters}
                className="mt-1 px-3 py-1.5 text-xs font-medium text-slate-900 border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Reset
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {carParks.map((cp) => {
              const isSelected = cp.id === selectedCarParkId;
              const lotInfo = getLotsForVehicle(cp, vehicleType);
              const available = lotInfo?.available ?? 0;
              const total = lotInfo?.total ?? 0;
              const status = lotInfo ? getAvailabilityStatus(available, total) : 'full';
              const statusLabel = lotInfo ? getAvailabilityLabel(status, available) : 'N/A';

              const statusColor = !lotInfo
                ? 'text-slate-400'
                : status === 'available'
                  ? 'text-emerald-700'
                  : status === 'limited'
                    ? 'text-amber-700'
                    : 'text-red-700';

              return (
                <li key={cp.id}>
                  <button
                    type="button"
                    onClick={() => onSelectCarPark(cp.id)}
                    className={`w-full px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors ${
                      isSelected ? 'bg-slate-100/90' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">
                        {cp.name}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 truncate">
                        <span>{cp.category}</span>
                        {cp.postalCode !== '000000' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">S({cp.postalCode})</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-slate-700">
                          ${cp.rates.hourlyEstimateSgd.toFixed(2)}/hr
                        </span>
                        {cp.distanceKm !== null && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums text-slate-700">
                              {cp.distanceKm.toFixed(1)} km
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className={`text-sm font-semibold font-mono tabular-nums ${statusColor}`}>
                        {lotInfo ? available : '—'}
                      </div>
                      <div className={`text-[11px] font-medium ${statusColor}`}>
                        {statusLabel}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}
