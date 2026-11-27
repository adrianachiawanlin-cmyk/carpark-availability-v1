import { useState } from 'react';
import { Bookmark, Check, Copy, X } from 'lucide-react';
import { getAvailabilityStatus } from '../services/carParkService';
import { CarParkWithDistance, VehicleLotType } from '../types/carpark';

interface CarParkDetailSheetProps {
  carPark: CarParkWithDistance | null;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onClose: () => void;
}

export function CarParkDetailSheet({
  carPark,
  isSaved,
  onToggleSave,
  onClose,
}: CarParkDetailSheetProps) {
  const [copiedPostal, setCopiedPostal] = useState(false);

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

  const lotTypes: { key: VehicleLotType; label: string }[] = [
    { key: 'C', label: 'Car' },
    { key: 'Y', label: 'Bike' },
    { key: 'H', label: 'Heavy' },
  ];

  return (
    <div
      role="dialog"
      aria-label={carPark.name}
      className="absolute bottom-3 right-3 left-3 sm:left-auto sm:w-[340px] z-[450] bg-white/95 backdrop-blur-sm border border-slate-200 rounded-xl p-4 shadow-sm space-y-3"
    >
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

      {/* Clean Lot Grid */}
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

      {/* Minimalist Rate & Spec Line */}
      <div className="pt-2 border-t border-slate-100 text-xs text-slate-600 space-y-1">
        <div className="truncate">{carPark.rates.weekdayDay}</div>
        <div className="text-slate-400 flex items-center gap-1.5">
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
    </div>
  );
}
