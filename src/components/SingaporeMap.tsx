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

  // Initialize Leaflet map once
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

    L.control.zoom({ position: 'topright' }).addTo(map);

    const cartoTiles = L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
      {
        attribution: '&copy; OpenStreetMap &copy; CARTO',
        subdomains: 'abcd',
        maxZoom: 19,
      }
    );

    cartoTiles.addTo(map);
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

  // Update car park markers whenever data, filter, or selection changes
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

      const fillColor = !lotInfo
        ? '#94a3b8'
        : status === 'available'
          ? '#059669'
          : status === 'limited'
            ? '#d97706'
            : '#dc2626';

      const marker = L.circleMarker([cp.lat, cp.lng], {
        radius: isSelected ? 9 : 6,
        color: isSelected ? '#0f172a' : '#ffffff',
        weight: isSelected ? 2.5 : 1.75,
        fillColor,
        fillOpacity: 0.95,
      });

      const lotText = lotInfo ? `${available} / ${total} lots` : 'No lots';
      const distText = cp.distanceKm !== null ? ` · ${cp.distanceKm.toFixed(2)} km` : '';
      const postalText = cp.postalCode !== '000000' ? `S(${cp.postalCode}) · ` : '';

      const tooltipEl = document.createElement('div');
      tooltipEl.style.fontFamily = "'DM Sans', sans-serif";
      tooltipEl.style.lineHeight = '1.35';

      const titleEl = document.createElement('div');
      titleEl.style.fontWeight = '600';
      titleEl.style.color = '#0f172a';
      titleEl.style.fontSize = '12px';
      titleEl.textContent = cp.name;

      const metaEl = document.createElement('div');
      metaEl.style.fontSize = '11px';
      metaEl.style.color = '#475569';
      metaEl.style.marginTop = '2px';
      metaEl.textContent = `${postalText}${lotText}${distText}`;

      tooltipEl.appendChild(titleEl);
      tooltipEl.appendChild(metaEl);

      marker.bindTooltip(tooltipEl, { direction: 'top', offset: [0, -6] });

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
        color: '#1d4ed8',
        weight: 1.25,
        dashArray: '5 5',
        fillColor: '#2563eb',
        fillOpacity: 0.06,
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

      {/* Minimalist Whole Island Reset */}
      <button
        type="button"
        onClick={handleFitIsland}
        className="absolute top-3 left-3 z-[400] px-3 py-1.5 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-lg text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-white shadow-xs transition-colors"
      >
        Whole Island
      </button>

      {/* Quiet Legend */}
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
