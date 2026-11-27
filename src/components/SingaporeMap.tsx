import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { getAvailabilityStatus, getLotsForVehicle } from '../services/carParkService';
import { CarParkWithDistance, PostalLookupResult, VehicleLotType } from '../types/carpark';

interface SingaporeMapProps {
  carParks: CarParkWithDistance[];
  selectedCarParkId: string | null;
  onSelectCarPark: (id: string) => void;
  postalLookup: PostalLookupResult | null;
  vehicleType: VehicleLotType;
}

const SINGAPORE_BOUNDS: L.LatLngBoundsExpression = [
  [1.235, 103.62],
  [1.468, 104.03],
];

const SINGAPORE_MAX_BOUNDS: L.LatLngBoundsExpression = [
  [1.14, 103.52],
  [1.54, 104.14],
];

function createFoliumPinIcon(color: string, isSelected: boolean): L.DivIcon {
  const scale = isSelected ? 1.18 : 1;
  const stroke = isSelected ? '#0f172a' : '#ffffff';
  const strokeWidth = isSelected ? 2.4 : 1.8;

  const svg = `
    <svg width="28" height="36" viewBox="0 0 28 36" xmlns="http://www.w3.org/2000/svg" style="transform: scale(${scale}); transform-origin: 14px 34px; filter: drop-shadow(0 2px 3px rgba(15,23,42,0.28));">
      <path d="M14 2C7.373 2 2 7.373 2 14c0 8.5 12 20 12 20s12-11.5 12-20c0-6.627-5.373-12-12-12z" fill="${color}" stroke="${stroke}" stroke-width="${strokeWidth}" />
      <text x="14" y="17.5" text-anchor="middle" fill="#ffffff" font-family="Plus Jakarta Sans, sans-serif" font-size="11" font-weight="700">P</text>
    </svg>
  `;

  return L.divIcon({
    html: svg,
    className: '',
    iconSize: [28, 36],
    iconAnchor: [14, 34],
    tooltipAnchor: [0, -30],
    popupAnchor: [0, -30],
  });
}

function buildMarkerCardDom(
  name: string,
  metaLine: string,
  lotLine: string,
  lotColor: string
): HTMLElement {
  const wrapper = document.createElement('div');
  wrapper.style.fontFamily = "'DM Sans', sans-serif";
  wrapper.style.lineHeight = '1.35';
  wrapper.style.minWidth = '150px';

  const titleEl = document.createElement('div');
  titleEl.style.fontWeight = '600';
  titleEl.style.color = '#0f172a';
  titleEl.style.fontSize = '12px';
  titleEl.textContent = name;

  const metaEl = document.createElement('div');
  metaEl.style.fontSize = '11px';
  metaEl.style.color = '#64748b';
  metaEl.style.marginTop = '2px';
  metaEl.textContent = metaLine;

  const lotEl = document.createElement('div');
  lotEl.style.fontSize = '11px';
  lotEl.style.fontWeight = '600';
  lotEl.style.color = lotColor;
  lotEl.style.marginTop = '3px';
  lotEl.style.fontFamily = "'JetBrains Mono', monospace";
  lotEl.textContent = lotLine;

  wrapper.appendChild(titleEl);
  wrapper.appendChild(metaEl);
  wrapper.appendChild(lotEl);
  return wrapper;
}

export function SingaporeMap({
  carParks,
  selectedCarParkId,
  onSelectCarPark,
  postalLookup,
  vehicleType,
}: SingaporeMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const postalLayerRef = useRef<L.LayerGroup | null>(null);

  // Initialize Leaflet (Folium engine) map once with Folium-style base layer switcher
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [1.3521, 103.8198],
      zoom: 12,
      minZoom: 11,
      maxZoom: 18,
      maxBounds: SINGAPORE_MAX_BOUNDS,
      maxBoundsViscosity: 0.9,
      zoomControl: false,
    });

    const openStreetMap = L.tileLayer(
      'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }
    );

    const cartoPositron = L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
      {
        attribution: '&copy; OpenStreetMap &copy; CARTO',
        subdomains: 'abcd',
        maxZoom: 19,
      }
    );

    const cartoVoyager = L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
      {
        attribution: '&copy; OpenStreetMap &copy; CARTO',
        subdomains: 'abcd',
        maxZoom: 19,
      }
    );

    // Folium-style default tiles + LayerControl
    openStreetMap.addTo(map);

    L.control.zoom({ position: 'topright' }).addTo(map);
    L.control
      .layers(
        {
          OpenStreetMap: openStreetMap,
          'CartoDB Positron': cartoPositron,
          'CartoDB Voyager': cartoVoyager,
        },
        undefined,
        { position: 'topright', collapsed: true }
      )
      .addTo(map);

    map.fitBounds(SINGAPORE_BOUNDS, { padding: [24, 24] });

    markersLayerRef.current = L.layerGroup().addTo(map);
    postalLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      postalLayerRef.current = null;
    };
  }, []);

  // Update Folium teardrop markers
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    for (const cp of carParks) {
      const lotInfo = getLotsForVehicle(cp, vehicleType);
      const available = lotInfo?.available ?? 0;
      const total = lotInfo?.total ?? 0;
      const status = lotInfo ? getAvailabilityStatus(available, total) : 'full';
      const isSelected = cp.id === selectedCarParkId;

      const pinColor = !lotInfo
        ? '#64748b'
        : status === 'available'
          ? '#16a34a'
          : status === 'limited'
            ? '#d97706'
            : '#dc2626';

      const marker = L.marker([cp.lat, cp.lng], {
        icon: createFoliumPinIcon(pinColor, isSelected),
        zIndexOffset: isSelected ? 500 : 0,
      });

      const postalPart = cp.postalCode !== '000000' ? `S(${cp.postalCode})` : cp.code;
      const distPart = cp.distanceKm !== null ? ` · ${cp.distanceKm.toFixed(2)} km` : '';
      const metaLine = `${cp.category} · ${postalPart}${distPart}`;
      const lotLine = lotInfo ? `${available} / ${total} lots` : 'No lots';

      marker.bindTooltip(buildMarkerCardDom(cp.name, metaLine, lotLine, pinColor), {
        direction: 'top',
      });

      marker.bindPopup(buildMarkerCardDom(cp.name, metaLine, lotLine, pinColor));

      marker.on('click', () => {
        onSelectCarPark(cp.id);
      });

      marker.addTo(layer);
    }
  }, [carParks, selectedCarParkId, vehicleType, onSelectCarPark]);

  // Center on postal search (with 3 km radius circle) or fit keyword search results
  useEffect(() => {
    const map = mapRef.current;
    const postalLayer = postalLayerRef.current;
    if (!map || !postalLayer) return;

    postalLayer.clearLayers();

    if (postalLookup) {
      const { lat, lng, postalCode, sectorInfo } = postalLookup;

      L.circle([lat, lng], {
        radius: 3000,
        color: '#2563eb',
        weight: 1.5,
        dashArray: '6 5',
        fillColor: '#3b82f6',
        fillOpacity: 0.08,
        interactive: false,
      }).addTo(postalLayer);

      const pin = L.circleMarker([lat, lng], {
        radius: 7,
        color: '#ffffff',
        weight: 2,
        fillColor: '#1d4ed8',
        fillOpacity: 1,
      });

      pin.bindTooltip(`S(${postalCode}) · ${sectorInfo.areaName}`, {
        direction: 'top',
        offset: [0, -6],
      });

      pin.addTo(postalLayer);
      map.flyTo([lat, lng], 13.5, { duration: 0.5 });
      return;
    }

    if (carParks.length === 0) {
      map.fitBounds(SINGAPORE_BOUNDS, { padding: [24, 24], animate: true });
    } else if (carParks.length === 1) {
      map.flyTo([carParks[0].lat, carParks[0].lng], 15, { duration: 0.45 });
    } else {
      const bounds = L.latLngBounds(carParks.map((cp) => [cp.lat, cp.lng] as [number, number]));
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 15, animate: true });
    }
  }, [postalLookup, carParks]);

  // Pan gently when user clicks a car park from the list while zoomed in
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedCarParkId) return;
    const target = carParks.find((cp) => cp.id === selectedCarParkId);
    if (!target) return;
    if (map.getZoom() >= 13) {
      map.panTo([target.lat, target.lng], { animate: true, duration: 0.35 });
    }
  }, [selectedCarParkId, carParks]);

  const handleFitIsland = () => {
    mapRef.current?.fitBounds(SINGAPORE_BOUNDS, { padding: [24, 24], animate: true });
  };

  return (
    <div className="relative w-full h-full min-h-[380px] bg-slate-100">
      <div ref={containerRef} className="w-full h-full z-0" />

      <button
        type="button"
        onClick={handleFitIsland}
        className="absolute top-3 left-3 z-[400] px-3 py-1.5 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-lg text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-white shadow-xs transition-colors"
      >
        Whole Island
      </button>

      <div className="absolute bottom-3 left-3 z-[400] px-3 py-1.5 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-lg text-xs text-slate-600 flex items-center gap-3">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-600 inline-block" />
          Available
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-amber-600 inline-block" />
          Limited
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-red-600 inline-block" />
          Full
        </span>
      </div>
    </div>
  );
}
