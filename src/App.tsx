import { useCallback, useEffect, useMemo, useState } from 'react';
import { ApiIntegrationView } from './components/ApiIntegrationView';
import { CarParkDetailSheet } from './components/CarParkDetailSheet';
import { DiscussionView } from './components/DiscussionView';
import { DisqusFeedback } from './components/DisqusFeedback';
import { MinimalDirectory } from './components/MinimalDirectory';
import { SingaporeMap } from './components/SingaporeMap';
import { TopBar } from './components/TopBar';
import { TrafficAndTrainView } from './components/TrafficAndTrainView';
import { calculateHaversineKm, resolvePostalCode } from './data/singaporePostalSectors';
import {
  fetchCarParkFeed,
  fetchTrafficIncidents,
  fetchTrainServiceAlerts,
  getLotsForVehicle,
  simulateLotDelta,
} from './services/carParkService';
import {
  ActiveView,
  CarPark,
  CarParkCategory,
  CarParkWithDistance,
  DirectionsRoute,
  TrafficIncident,
  TrainServiceAlertData,
  UserLocation,
  VehicleLotType,
} from './types/carpark';

const SAVED_STORAGE_KEY = 'parksg_saved_carparks_v1';
const RECENT_SEARCHES_KEY = 'parksg_recent_searches_v1';
const MAX_RECENT_SEARCHES = 5;

export default function App() {
  const [carParks, setCarParks] = useState<CarPark[]>([]);
  const [trafficIncidents, setTrafficIncidents] = useState<TrafficIncident[]>([]);
  const [trainAlert, setTrainAlert] = useState<TrainServiceAlertData>({
    status: 1,
    affectedSegments: [],
    messages: [],
  });
  const [showTrafficOnMap, setShowTrafficOnMap] = useState(false);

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

  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const [selectedCarParkId, setSelectedCarParkId] = useState<string | null>(null);
  const [activeRoute, setActiveRoute] = useState<DirectionsRoute | null>(null);
  const [isSheetCommentsOpen, setIsSheetCommentsOpen] = useState(false);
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
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter((item): item is string => typeof item === 'string').slice(0, MAX_RECENT_SEARCHES);
        }
      }
    } catch {
      // Ignore malformed localStorage
    }
    return [];
  });

  const loadFeed = useCallback(async (manualRefresh = false) => {
    if (manualRefresh) setIsRefreshing(true);

    const [carParkRes, trafficRes, trainRes] = await Promise.all([
      fetchCarParkFeed(),
      fetchTrafficIncidents(),
      fetchTrainServiceAlerts(),
    ]);

    setFeedSource(carParkRes.source);
    setIsLtaConfigured(carParkRes.configured);
    setFeedError(carParkRes.error);

    if (carParkRes.source === 'preview' && manualRefresh) {
      setCarParks((prev) =>
        prev.length > 0 ? simulateLotDelta(prev) : carParkRes.carParks
      );
    } else {
      setCarParks(carParkRes.carParks);
    }

    setTrafficIncidents(trafficRes.incidents);
    setTrainAlert(trainRes.alert);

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

  useEffect(() => {
    try {
      localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(recentSearches));
    } catch {
      // Ignore storage quota issues
    }
  }, [recentSearches]);

  const recordRecentSearch = useCallback((rawQuery: string) => {
    const cleaned = rawQuery.trim();
    if (cleaned.length < 2) return;
    setRecentSearches((prev) => {
      const filtered = prev.filter((item) => item.toLowerCase() !== cleaned.toLowerCase());
      return [cleaned, ...filtered].slice(0, MAX_RECENT_SEARCHES);
    });
  }, []);

  const postalLookup = useMemo(
    () => resolvePostalCode(searchQuery, carParks),
    [searchQuery, carParks]
  );

  const hasActiveSearch = searchQuery.trim().length > 0;

  const carParksWithDistance = useMemo<CarParkWithDistance[]>(() => {
    const origin = postalLookup
      ? { lat: postalLookup.lat, lng: postalLookup.lng }
      : userLocation
        ? { lat: userLocation.lat, lng: userLocation.lng }
        : null;

    if (!origin) {
      return carParks.map((cp) => ({ ...cp, distanceKm: null }));
    }

    return carParks
      .map((cp) => ({
        ...cp,
        distanceKm: calculateHaversineKm(origin.lat, origin.lng, cp.lat, cp.lng),
      }))
      .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
  }, [carParks, postalLookup, userLocation]);

  const displayedCarParks = useMemo(() => {
    const trimmed = searchQuery.trim().toLowerCase();

    if (activeView === 'directory' && !hasActiveSearch && !userLocation) {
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

    if (postalLookup || (!hasActiveSearch && userLocation)) {
      const withinRadius = base.filter((cp) => (cp.distanceKm ?? 999) <= 3.0);
      return withinRadius.length > 0 ? withinRadius : base.slice(0, 5);
    }

    return base;
  }, [
    carParksWithDistance,
    searchQuery,
    hasActiveSearch,
    postalLookup,
    userLocation,
    activeView,
    savedIds,
    categoryFilter,
    vehicleType,
  ]);

  useEffect(() => {
    if (activeView === 'directory' && !hasActiveSearch && !userLocation) {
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
  }, [activeView, hasActiveSearch, userLocation, postalLookup, displayedCarParks]);

  const selectedCarPark = useMemo(
    () =>
      selectedCarParkId
        ? displayedCarParks.find((cp) => cp.id === selectedCarParkId) ?? null
        : null,
    [displayedCarParks, selectedCarParkId]
  );

  useEffect(() => {
    if (!selectedCarParkId || (activeRoute && activeRoute.destinationId !== selectedCarParkId)) {
      setActiveRoute(null);
    }
    setIsSheetCommentsOpen(false);
  }, [selectedCarParkId, activeRoute]);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (activeView !== 'directory' || trimmed.length < 2) return;
    if (!postalLookup && displayedCarParks.length === 0) return;

    const timer = setTimeout(() => {
      recordRecentSearch(trimmed);
    }, 900);
    return () => clearTimeout(timer);
  }, [searchQuery, activeView, postalLookup, displayedCarParks.length, recordRecentSearch]);

  const handleToggleSave = (id: string) => {
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectCarPark = (id: string) => {
    if (searchQuery.trim().length >= 2) {
      recordRecentSearch(searchQuery);
    }
    setSelectedCarParkId(id);
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setLocationError(null);
  };

  const handleLocateUser = () => {
    setLocationError(null);
    if (!('geolocation' in navigator)) {
      setLocationError('Geolocation is not supported in this browser.');
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const inSingapore =
          latitude >= 1.1 &&
          latitude <= 1.55 &&
          longitude >= 103.5 &&
          longitude <= 104.2;

        setIsLocating(false);
        if (!inSingapore) {
          setLocationError(
            `Detected location (${latitude.toFixed(2)}, ${longitude.toFixed(2)}) is outside Singapore.`
          );
          return;
        }

        setUserLocation({
          lat: latitude,
          lng: longitude,
          label: 'Current Location',
        });
        setSearchQuery('');
      },
      () => {
        setIsLocating(false);
        setLocationError('Location access denied or unavailable.');
      },
      { enableHighAccuracy: true, timeout: 7000 }
    );
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setUserLocation(null);
    setLocationError(null);
    setCategoryFilter('All');
    setVehicleType('C');
  };

  return (
    <div className="h-screen flex flex-col bg-white text-slate-900 overflow-hidden">
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        savedCount={savedIds.size}
        incidentCount={trafficIncidents.length}
        hasTrainDisruption={trainAlert.status === 2}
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
      ) : activeView === 'traffic' ? (
        <TrafficAndTrainView
          incidents={trafficIncidents}
          trainAlert={trainAlert}
          lastSyncedAt={lastSyncedAt}
        />
      ) : activeView === 'discussion' ? (
        <DiscussionView
          selectedCarParkId={selectedCarPark?.id ?? null}
          selectedCarParkName={selectedCarPark?.name ?? null}
        />
      ) : (
        <main className="flex-1 overflow-y-auto bg-white">
          <div className="h-[calc(100vh-3.5rem)] min-h-[520px] flex flex-col lg:flex-row overflow-hidden">
            <MinimalDirectory
              searchQuery={searchQuery}
              onSearchChange={handleSearchChange}
              onCommitSearch={recordRecentSearch}
              recentSearches={recentSearches}
              onClearRecentSearches={() => setRecentSearches([])}
              postalLookup={postalLookup}
              userLocation={userLocation}
              onUseCurrentLocation={handleLocateUser}
              onClearUserLocation={() => {
                setUserLocation(null);
                setLocationError(null);
              }}
              isLocating={isLocating}
              locationError={locationError}
              categoryFilter={categoryFilter}
              onCategoryChange={setCategoryFilter}
              vehicleType={vehicleType}
              onVehicleTypeChange={setVehicleType}
              carParks={displayedCarParks}
              selectedCarParkId={selectedCarParkId}
              onSelectCarPark={handleSelectCarPark}
              onResetFilters={handleResetFilters}
              isLoading={isLoading}
              isSavedView={activeView === 'saved'}
              hasActiveSearch={hasActiveSearch}
            />

            <div className="relative flex-1 min-h-[340px] h-full">
              <SingaporeMap
                carParks={displayedCarParks}
                selectedCarParkId={selectedCarParkId}
                onSelectCarPark={handleSelectCarPark}
                postalLookup={postalLookup}
                userLocation={
                  activeView === 'directory' && !hasActiveSearch && !postalLookup
                    ? userLocation
                    : null
                }
                vehicleType={vehicleType}
                activeRoute={activeRoute}
                trafficIncidents={trafficIncidents}
                showTrafficIncidents={showTrafficOnMap}
                onToggleTrafficIncidents={() => setShowTrafficOnMap((v) => !v)}
              />

              <CarParkDetailSheet
                carPark={selectedCarPark}
                allCarParks={carParks}
                postalLookup={postalLookup}
                userLocation={userLocation}
                onSaveUserLocation={setUserLocation}
                isSaved={selectedCarPark ? savedIds.has(selectedCarPark.id) : false}
                onToggleSave={handleToggleSave}
                onClose={() => {
                  setSelectedCarParkId(null);
                  setActiveRoute(null);
                  setIsSheetCommentsOpen(false);
                }}
                activeRoute={activeRoute}
                onSetRoute={setActiveRoute}
                isCommentsOpen={isSheetCommentsOpen}
                onToggleComments={() => setIsSheetCommentsOpen((v) => !v)}
              />
            </div>
          </div>

          <section
            id="feedback"
            aria-label="Feedback"
            className="border-t border-slate-200 bg-white"
          >
            <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-5">
              <div className="border-b border-slate-100 pb-3 space-y-1">
                <h2 className="text-base font-semibold text-slate-900 tracking-tight">
                  Feedback & Carpark Updates
                </h2>
                <p className="text-xs text-slate-500">
                  Leave feedback on ParkSG, report lot discrepancies, or share local parking tips.
                </p>
              </div>

              <div className="min-h-[240px]">
                <DisqusFeedback
                  shortname="carpark-lots"
                  url={
                    typeof window !== 'undefined'
                      ? window.location.origin
                      : 'https://parksg.app'
                  }
                  identifier="parksg-feedback"
                  title="ParkSG Feedback & Carpark Updates"
                />
              </div>
            </div>
          </section>
        </main>
      )}
    </div>
  );
}
