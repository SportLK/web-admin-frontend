import React from 'react';

/** Shown when a page's data could not be loaded, so an outage never looks like "no data". */
export function LoadError({ message, onRetry }: { message: string | null; onRetry: () => void }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 flex items-center justify-between gap-3"
    >
      <span>{message}</span>
      <button type="button" onClick={onRetry} className="font-semibold underline hover:no-underline shrink-0">
        Retry
      </button>
    </div>
  );
}
