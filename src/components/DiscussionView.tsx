import { DiscussionEmbed } from 'disqus-react';

interface DiscussionViewProps {
  selectedCarParkName?: string | null;
  selectedCarParkId?: string | null;
}

export function DiscussionView({
  selectedCarParkName,
  selectedCarParkId,
}: DiscussionViewProps) {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://parksg.app';
  const identifier = selectedCarParkId || 'parksg-carpark-lots';
  const title = selectedCarParkName
    ? `${selectedCarParkName} · Carpark Lots Discussion`
    : 'Singapore Car Park Lots Discussion';
  const url = selectedCarParkId
    ? `${origin}/?carpark=${encodeURIComponent(selectedCarParkId)}`
    : origin;

  return (
    <main className="flex-1 overflow-y-auto bg-white">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="border-b border-slate-200 pb-4 space-y-1">
          <h1 className="text-lg font-semibold text-slate-900 tracking-tight">
            {selectedCarParkName ? selectedCarParkName : 'Carpark Discussion'}
          </h1>
          <p className="text-xs text-slate-500">
            Share live lot updates, gantry issues, and parking tips for Singapore car parks.
          </p>
        </div>

        <div className="min-h-[320px]">
          <DiscussionEmbed
            key={identifier}
            shortname="carpark-lots"
            config={{
              url,
              identifier,
              title,
              language: 'en',
            }}
          />
        </div>
      </div>
    </main>
  );
}
