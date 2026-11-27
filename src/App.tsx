import { useCallback, useEffect, useMemo, useState } from 'react';
import { ApiIntegrationView } from './components/ApiIntegrationView';
import { CarParkDetailSheet } from './components/CarParkDetailSheet';
import { MinimalDirectory } from './components/MinimalDirectory';
import { SingaporeMap } from './components/SingaporeMap';
import { TopBar } from './components/TopBar';
import { calculateHaversineKm, resolvePostalCode } from './data/singaporePostalSectors';
import {
  fetchCarParkFeed,
  getLotsForVehicle,
  simulateLotDelta,
} from './services/carParkService';
import {
  ActiveView,
  CarPark,
  CarParkCategory,
  CarParkWithDistance,
  VehicleLotType,
} from './types/carpark';

const SAVED_STORAGE_KEY = 'parksg_saved_carparks_v1';

export default function App() {
  const [carParks, setCarParks] = useState<CarPark[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeView, setActiveView] = useState<ActiveView>('directory');

  const [feedSource, setFeedSource] = useState<'lta-datamall' | 'preview' | 'fallback'>('preview');
  const [isLtaConfigured, setIsLtaConfigured] = useState(false);
  const [feedError, setFeedError] = useState<string | undefined>(undefined);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('Just now');

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | CarParkCategory>('All');
  const [vehicleType, setVehicleType] = useState<VehicleLotType>('C');

  const [selectedCarParkId, setSelectedCarParkId] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(SAVED_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return new Set(parsed);
      }
    } catch {
      // Ignore malformed localStorage
    }
    return new Set(['mall-ion', 'hdb-tp25', 'ura-tgm2']);
  });

  const loadFeed = useCallback(async (manualRefresh = false) => {
    if (manualRefresh) setIsRefreshing(true);

    const result = await fetchCarParkFeed();

    setFeedSource(result.source);
    setIsLtaConfigured(result.configured);
    setFeedError(result.error);

    if (result.source === 'preview' && manualRefresh) {
      setCarParks((prev) =>
        prev.length > 0 ? simulateLotDelta(prev) : result.carParks
      );
    } else {
      setCarParks(result.carParks);
    }

    setLastSyncedAt(
      new Date().toLocaleTimeString('en-SG', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    );
    setIsLoading(false);
    setIsRefreshing(false);
  }, []);

  useEffect(() => {
    loadFeed(false);
    const interval = setInterval(() => {
      loadFeed(false);
    }, 20_000);
    return () => clearInterval(interval);
  }, [loadFeed]);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(Array.from(savedIds)));
    } catch {
      // Ignore storage quota issues
    }
  }, [savedIds]);

  const postalLookup = useMemo(
    () => resolvePostalCode(searchQuery, carParks),
    [searchQuery, carParks]
  );

  const carParksWithDistance = useMemo<CarParkWithDistance[]>(() => {
    if (!postalLookup) {
      return carParks.map((cp) => ({ ...cp, distanceKm: null }));
    }
    return carParks
      .map((cp) => ({
        ...cp,
        distanceKm: calculateHaversineKm(postalLookup.lat, postalLookup.lng, cp.lat, cp.lng),
      }))
      .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
  }, [carParks, postalLookup]);

  const hasActiveSearch = searchQuery.trim().length > 0;

  const displayedCarParks = useMemo(() => {
    const trimmed = searchQuery.trim().toLowerCase();

    if (activeView === 'directory' && !hasActiveSearch) {
      return [];
    }

    const base = carParksWithDistance.filter((cp) => {
      if (activeView === 'saved' && !savedIds.has(cp.id)) return false;
      if (categoryFilter !== 'All' && cp.category !== categoryFilter) return false;

      const lotInfo = getLotsForVehicle(cp, vehicleType);
      if (vehicleType === 'H' && !lotInfo) return false;

      if (postalLookup) return true;
      if (!trimmed) return true;

      return (
        cp.name.toLowerCase().includes(trimmed) ||
        cp.postalCode.includes(trimmed) ||
        cp.code.toLowerCase().includes(trimmed) ||
        cp.address.toLowerCase().includes(trimmed) ||
        cp.planningArea.toLowerCase().includes(trimmed) ||
        cp.district.toLowerCase().includes(trimmed)
      );
    });

    if (postalLookup) {
      const withinRadius = base.filter((cp) => (cp.distanceKm ?? 999) <= 3.0);
      return withinRadius.length > 0 ? withinRadius : base.slice(0, 5);
    }

    return base;
  }, [
    carParksWithDistance,
    searchQuery,
    hasActiveSearch,
    postalLookup,
    activeView,
    savedIds,
    categoryFilter,
    vehicleType,
  ]);

  // Select exact postal match if present when searching a postal code, or clear when search is empty
  useEffect(() => {
    if (activeView === 'directory' && !hasActiveSearch) {
      setSelectedCarParkId(null);
      return;
    }
    if (postalLookup?.exactMatchCarParkId) {
      const inResults = displayedCarParks.some(
        (cp) => cp.id === postalLookup.exactMatchCarParkId
      );
      if (inResults) {
        setSelectedCarParkId(postalLookup.exactMatchCarParkId);
      }
    }
  }, [activeView, hasActiveSearch, postalLookup, displayedCarParks]);

  const selectedCarPark = useMemo(
    () =>
      selectedCarParkId
        ? displayedCarParks.find((cp) => cp.id === selectedCarParkId) ?? null
        : null,
    [displayedCarParks, selectedCarParkId]
  );

  const handleToggleSave = (id: string) => {
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('All');
    setVehicleType('C');
  };

  return (
    <div className="h-screen flex flex-col bg-white text-slate-900 overflow-hidden">
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        savedCount={savedIds.size}
        isRefreshing={isRefreshing}
        onRefreshLots={() => loadFeed(true)}
      />

      {activeView === 'api' ? (
        <main className="flex-1 overflow-y-auto bg-white">
          <ApiIntegrationView
            feedSource={feedSource}
            isConfigured={isLtaConfigured}
            lastSyncedAt={lastSyncedAt}
            errorMessage={feedError}
          />
        </main>
      ) : (
        <main className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
          <MinimalDirectory
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            postalLookup={postalLookup}
            categoryFilter={categoryFilter}
            onCategoryChange={setCategoryFilter}
            vehicleType={vehicleType}
            onVehicleTypeChange={setVehicleType}
            carParks={displayedCarParks}
            selectedCarParkId={selectedCarParkId}
            onSelectCarPark={setSelectedCarParkId}
            onResetFilters={handleResetFilters}
            isLoading={isLoading}
            isSavedView={activeView === 'saved'}
            hasActiveSearch={hasActiveSearch}
          />

          <div className="relative flex-1 min-h-[340px] h-full">
            <SingaporeMap
              carParks={displayedCarParks}
              selectedCarParkId={selectedCarParkId}
              onSelectCarPark={setSelectedCarParkId}
              postalLookup={postalLookup}
              vehicleType={vehicleType}
            />

            <CarParkDetailSheet
              carPark={selectedCarPark}
              isSaved={selectedCarPark ? savedIds.has(selectedCarPark.id) : false}
              onToggleSave={handleToggleSave}
              onClose={() => setSelectedCarParkId(null)}
            />
          </div>
        </main>
      )}
    </div>
  );
}
