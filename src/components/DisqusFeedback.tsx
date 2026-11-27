import { useEffect, useId, useMemo, useState } from 'react';

interface DisqusFeedbackProps {
  identifier: string;
  title: string;
  url: string;
  shortname?: string;
}

export function DisqusFeedback({
  identifier,
  title,
  url,
  shortname = 'carpark-lots',
}: DisqusFeedbackProps) {
  const frameId = useId();
  const [height, setHeight] = useState(240);
  const [loadFailed, setLoadFailed] = useState(false);

  const iframeSrc = useMemo(() => {
    const params = new URLSearchParams({
      shortname,
      identifier,
      title,
      url,
      language: 'en',
      frameId,
    });
    return `/disqus.html?${params.toString()}`;
  }, [shortname, identifier, title, url, frameId]);

  useEffect(() => {
    setLoadFailed(false);
    setHeight(240);
  }, [iframeSrc]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as { type?: string; frameId?: string; height?: number } | null;
      if (!data || data.frameId !== frameId) return;

      if (data.type === 'disqus-resize' && typeof data.height === 'number') {
        const clamped = Math.max(200, Math.min(2200, Math.ceil(data.height)));
        setHeight(clamped);
      } else if (data.type === 'disqus-error') {
        setLoadFailed(true);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [frameId]);

  if (loadFailed) {
    return (
      <div className="p-4 border border-slate-200 rounded-lg text-xs text-slate-600 flex items-center justify-between gap-4">
        <span>
          Disqus comments could not load right now.
        </span>
        <button
          type="button"
          onClick={() => setLoadFailed(false)}
          className="px-2.5 py-1 font-medium text-slate-900 border border-slate-200 rounded-md hover:bg-slate-50 shrink-0"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <iframe
      key={iframeSrc}
      title={`Disqus discussion: ${title}`}
      src={iframeSrc}
      style={{ height: `${height}px` }}
      className="w-full border-0 bg-white block"
      loading="lazy"
    />
  );
}
