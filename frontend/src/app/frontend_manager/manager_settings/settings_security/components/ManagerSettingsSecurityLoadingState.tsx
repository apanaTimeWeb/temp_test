import React from 'react';

export function ManagerSettingsSecurityLoadingState(): React.JSX.Element {
  return (
    <div
      className="space-y-6 p-4 sm:p-6 motion-safe:animate-pulse"
      role="status"
      aria-label="Loading security settings"
    >
      <div className="space-y-2">
        <div className="h-7 w-56 rounded-lg bg-surface-highlight" />
        <div className="h-4 w-80 rounded-md bg-surface-highlight" />
      </div>

      <div className="flex items-center gap-2">
        {[1, 2, 3, 4].map((idx) => (
          <div key={idx} className="h-10 w-28 rounded-xl bg-surface-highlight" />
        ))}
      </div>

      <div className="rounded-2xl border border-border bg-card p-6 space-y-4">
        {[1, 2, 3].map((row) => (
          <div key={row} className="h-12 w-full rounded-xl bg-surface-highlight" />
        ))}
      </div>
    </div>
  );
}
