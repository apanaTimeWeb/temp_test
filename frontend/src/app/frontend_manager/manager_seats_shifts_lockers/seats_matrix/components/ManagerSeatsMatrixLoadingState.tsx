import React from 'react';

export function ManagerSeatsMatrixLoadingState(): React.JSX.Element {
  return (
    <div
      className="space-y-6 p-4 sm:p-6 motion-safe:animate-pulse"
      role="status"
      aria-label="Loading seats matrix"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-48 rounded-lg bg-surface-highlight" />
          <div className="h-4 w-72 rounded-md bg-surface-highlight" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-10 w-28 rounded-xl bg-surface-highlight" />
          <div className="h-10 w-32 rounded-xl bg-surface-highlight" />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((idx) => (
          <div
            key={idx}
            className="h-20 rounded-2xl border border-border bg-card p-3"
          />
        ))}
      </div>
    </div>
  );
}
