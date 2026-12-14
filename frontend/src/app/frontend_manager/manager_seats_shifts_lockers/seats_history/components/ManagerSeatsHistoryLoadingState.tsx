import React from 'react';

export function ManagerSeatsHistoryLoadingState(): React.JSX.Element {
  return (
    <div
      className="space-y-6 p-4 sm:p-6 motion-safe:animate-pulse"
      role="status"
      aria-label="Loading seats history"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-48 rounded-lg bg-surface-highlight" />
          <div className="h-4 w-64 rounded-md bg-surface-highlight" />
        </div>
        <div className="h-10 w-32 rounded-xl bg-surface-highlight" />
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
        <div className="h-10 w-full rounded-xl bg-surface-highlight" />
        {[1, 2, 3, 4, 5, 6].map((row) => (
          <div key={row} className="h-12 w-full rounded-xl bg-surface-highlight" />
        ))}
      </div>
    </div>
  );
}
