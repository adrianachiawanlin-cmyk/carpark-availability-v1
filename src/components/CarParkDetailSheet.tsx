import { useEffect, useState } from 'react';
import { Bookmark, Check, Copy, ExternalLink, Navigation, X } from 'lucide-react';
import { resolvePostalCode } from '../data/singaporePostalSectors';
import {
  fetchCarParkRates,
  fetchDirections,
  getAvailabilityStatus,
} from '../services/carParkService';
import {
  CarPark,
  CarParkWithDistance,
  DataGovRateInfo,
  DirectionsRoute,
  PostalLookupResult,
  VehicleLotType,
} from '../types/carpark';

interface CarParkDetailSheetProps {
  carPark: CarParkWithDistance | null;
  allCarParks: CarPark[];
  postalLookup: PostalLookupResult | null;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onClose: () => void;
  activeRoute: DirectionsRoute | null;
  onSetRoute: (route: DirectionsRoute | null) => void;
}

export function CarParkDetailSheet({
  carPark,
  allCarParks,
  postalLookup,
  isSaved,
  onToggleSave,
  onClose,
  activeRoute,
  onSetRoute,
}: CarParkDetailSheetProps) {
  const [copiedPostal, setCopiedPostal] = useState(false);
  const [liveRate, setLiveRate] = useState<DataGovRateInfo | null>(null);
  const [loadingRate, setLoadingRate] = useState(false);

  const [showOriginPrompt, setShowOriginPrompt] = useState(false);
  const [originPostalInput, setOriginPostalInput] = useState('');
  const [originError, setOriginError] = useState('');
  const [loadingRoute, setLoadingRoute] = useState(false);

  // Fetch live Data.gov.sg rates (d_9f6056bdb6b1dfba57f063593e4f34ae) when car park is selected
  useEffect(() => {
    if (!carPark) {
      setLiveRate(null);
      return;
    }
    let active = true;
    setLoadingRate(true);
    setShowOriginPrompt(false);
    setOriginError('');

    fetchCarParkRates(carPark.name).then((rate) => {
      if (!active) return;
      setLiveRate(rate);
      setLoadingRate(false);
    });

    return () => {
      active = false;
    };
  }, [carPark?.id, carPark?.name]);

  if (!carPark) return null;

  const handleCopyPostal = async () => {
    if (carPark.postalCode === '000000') return;
    try {
      await navigator.clipboard.writeText(carPark.postalCode);
      setCopiedPostal(true);
      setTimeout(() => setCopiedPostal(false), 1600);
    } catch {
      setCopiedPostal(false);
    }
  };

  const computeRouteFrom = async (
    fromLat: number,
    fromLng: number,
    originLabel: string
  ) => {
    setLoadingRoute(true);
    setOriginError('');
    const route = await fetchDirections(fromLat, fromLng, carPark.lat, carPark.lng);
    setLoadingRoute(false);

    if (!route) {
      setOriginError('Unable to calculate route right now.');
      return;
    }

    onSetRoute({
      destinationId: carPark.id,
      originLabel,
      ...route,
    });
    setShowOriginPrompt(false);
  };

  const handleGetDirectionsClick = () => {
    if (postalLookup) {
      void computeRouteFrom(
        postalLookup.lat,
        postalLookup.lng,
        `S(${postalLookup.postalCode})`
      );
      return;
    }
    setShowOriginPrompt((prev) => !prev);
  };

  const handleUseCurrentLocation = () => {
    if (!('geolocation' in navigator)) {
      setOriginError('Location not supported; enter a 6-digit Singapore postal code.');
      return;
    }
    setLoadingRoute(true);
    setOriginError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void computeRouteFrom(
          pos.coords.latitude,
          pos.coords.longitude,
          'Current Location'
        );
      },
      () => {
        setLoadingRoute(false);
        setOriginError('Location permission denied. Enter a 6-digit postal code instead.');
      },
      { timeout: 6000 }
    );
  };

  const handleOriginPostalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const lookup = resolvePostalCode(originPostalInput, allCarParks);
    if (!lookup) {
      setOriginError('Enter a valid 6-digit Singapore postal code.');
      return;
    }
    void computeRouteFrom(lookup.lat, lookup.lng, `S(${lookup.postalCode})`);
  };

  const lotTypes: { key: VehicleLotType; label: string }[] = [
    { key: 'C', label: 'Car' },
    { key: 'Y', label: 'Bike' },
    { key: 'H', label: 'Heavy' },
  ];

  const routeForThisCarPark =
    activeRoute && activeRoute.destinationId === carPark.id ? activeRoute : null;

  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    `${carPark.lat},${carPark.lng}`
  )}`;

  return (
    <div
      role="dialog"
      aria-label={carPark.name}
      className="absolute bottom-3 right-3 left-3 sm:left-auto sm:w-[360px] max-h-[82%] overflow-y-auto z-[450] bg-white/95 backdrop-blur-sm border border-slate-200 rounded-xl p-4 shadow-sm space-y-3"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <span>{carPark.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{carPark.code}</span>
            {carPark.postalCode !== '000000' && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={handleCopyPostal}
                  className="inline-flex items-center gap-1 font-mono tabular-nums text-slate-700 hover:text-slate-900"
                  title="Copy postal code"
                >
                  <span>S({carPark.postalCode})</span>
                  {copiedPostal ? (
                    <Check className="w-3 h-3 text-emerald-700" />
                  ) : (
                    <Copy className="w-3 h-3 text-slate-400" />
                  )}
                </button>
              </>
            )}
          </div>
          <h2 className="text-base font-semibold text-slate-900 mt-0.5 leading-snug">
            {carPark.name}
          </h2>
          <p className="text-xs text-slate-500 truncate">{carPark.address}</p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onToggleSave(carPark.id)}
            aria-label={isSaved ? 'Remove bookmark' : 'Save car park'}
            aria-pressed={isSaved}
            className={`p-1.5 rounded-md transition-colors ${
              isSaved
                ? 'text-slate-900 bg-slate-100'
                : 'text-slate-400 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="p-1.5 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Live Lot Breakdown */}
      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100">
        {lotTypes.map(({ key, label }) => {
          const lot = carPark.lots[key];
          if (!lot) {
            return (
              <div key={key}>
                <div className="text-[11px] text-slate-400">{label}</div>
                <div className="text-sm font-mono tabular-nums text-slate-400">—</div>
              </div>
            );
          }

          const status = getAvailabilityStatus(lot.available, lot.total);
          const color =
            status === 'available'
              ? 'text-emerald-700'
              : status === 'limited'
                ? 'text-amber-700'
                : 'text-red-700';

          return (
            <div key={key}>
              <div className="text-[11px] text-slate-500">{label}</div>
              <div className="font-mono tabular-nums">
                <span className={`text-sm font-semibold ${color}`}>{lot.available}</span>
                <span className="text-[11px] text-slate-400">/{lot.total}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Carpark Rates (Data.gov.sg d_9f6056bdb6b1dfba57f063593e4f34ae + fallback) */}
      <div className="pt-2 border-t border-slate-100 text-xs space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-slate-900">Carpark Rates</span>
          <span className="text-[11px] text-slate-400">
            {loadingRate
              ? 'Checking Data.gov.sg...'
              : liveRate
                ? 'Data.gov.sg'
                : `${carPark.agencySource} Tariff`}
          </span>
        </div>

        {liveRate ? (
          <dl className="space-y-1 text-slate-600">
            <div>
              <span className="text-slate-400">Weekday 1: </span>
              <span className="text-slate-800">{liveRate.weekdays_rate_1}</span>
            </div>
            {liveRate.weekdays_rate_2 && liveRate.weekdays_rate_2 !== '-' && (
              <div>
                <span className="text-slate-400">Weekday 2: </span>
                <span className="text-slate-800">{liveRate.weekdays_rate_2}</span>
              </div>
            )}
            {liveRate.saturday_rate && liveRate.saturday_rate !== '-' && (
              <div>
                <span className="text-slate-400">Sat: </span>
                <span className="text-slate-800">{liveRate.saturday_rate}</span>
              </div>
            )}
            {liveRate.sunday_publicholiday_rate &&
              liveRate.sunday_publicholiday_rate !== '-' && (
                <div>
                  <span className="text-slate-400">Sun / PH: </span>
                  <span className="text-slate-800">{liveRate.sunday_publicholiday_rate}</span>
                </div>
              )}
          </dl>
        ) : (
          <dl className="space-y-1 text-slate-600">
            <div>
              <span className="text-slate-400">Weekday: </span>
              <span className="text-slate-800">{carPark.rates.weekdayDay}</span>
            </div>
            <div>
              <span className="text-slate-400">Evening: </span>
              <span className="text-slate-800">{carPark.rates.weekdayEvening}</span>
            </div>
            <div>
              <span className="text-slate-400">Weekend / PH: </span>
              <span className="text-slate-800">{carPark.rates.weekendPublicHoliday}</span>
            </div>
          </dl>
        )}

        <div className="text-[11px] text-slate-400 flex items-center gap-1.5 pt-0.5">
          <span>{carPark.carParkType}</span>
          {carPark.heightLimitMeters && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{carPark.heightLimitMeters.toFixed(2)}m</span>
            </>
          )}
          {carPark.evChargers > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{carPark.evChargers} EV</span>
            </>
          )}
        </div>
      </div>

      {/* Directions to Carpark */}
      <div className="pt-2.5 border-t border-slate-100 space-y-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleGetDirectionsClick}
            disabled={loadingRoute}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg transition-colors"
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>
              {loadingRoute
                ? 'Routing...'
                : routeForThisCarPark
                  ? 'Update Route'
                  : 'Directions'}
            </span>
          </button>

          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <span>Google Maps</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {/* Origin picker when no postal search is active */}
        {showOriginPrompt && (
          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
            <form onSubmit={handleOriginPostalSubmit} className="flex items-center gap-1.5">
              <input
                type="text"
                value={originPostalInput}
                onChange={(e) => setOriginPostalInput(e.target.value)}
                placeholder="Start postal (e.g. 529510)"
                aria-label="Starting 6-digit Singapore postal code"
                className="flex-1 h-8 px-2.5 text-xs bg-white border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
              <button
                type="submit"
                className="h-8 px-2.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md"
              >
                Go
              </button>
            </form>
            <button
              type="button"
              onClick={handleUseCurrentLocation}
              className="text-[11px] font-medium text-blue-700 hover:underline"
            >
              Use current GPS location
            </button>
            {originError && (
              <p className="text-[11px] text-red-700">{originError}</p>
            )}
          </div>
        )}

        {/* Active Route Summary & Steps */}
        {routeForThisCarPark && (
          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
            <div className="flex items-center justify-between text-xs">
              <div className="font-medium text-slate-900 font-mono tabular-nums">
                {routeForThisCarPark.distanceKm.toFixed(1)} km · ~{routeForThisCarPark.durationMinutes} min
              </div>
              <button
                type="button"
                onClick={() => onSetRoute(null)}
                className="text-[11px] text-slate-500 hover:text-slate-900"
              >
                Clear
              </button>
            </div>
            <div className="text-[11px] text-slate-500">
              From {routeForThisCarPark.originLabel}
            </div>
            {routeForThisCarPark.steps.length > 0 && (
              <ol className="space-y-1 max-h-24 overflow-y-auto pt-1 border-t border-slate-200 text-[11px] text-slate-600">
                {routeForThisCarPark.steps.slice(0, 6).map((step, i) => (
                  <li key={i} className="flex items-baseline justify-between gap-2">
                    <span className="truncate">
                      {i + 1}. {step.instruction}
                    </span>
                    {step.distanceMeters > 0 && (
                      <span className="font-mono text-slate-400 shrink-0 tabular-nums">
                        {step.distanceMeters >= 1000
                          ? `${(step.distanceMeters / 1000).toFixed(1)}km`
                          : `${step.distanceMeters}m`}
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
