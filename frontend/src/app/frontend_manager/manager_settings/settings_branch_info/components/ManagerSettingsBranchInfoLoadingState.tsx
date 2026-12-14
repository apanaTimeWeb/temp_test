import React from 'react';

export function ManagerSettingsBranchInfoLoadingState(): React.JSX.Element {
  return (
    <div
      className="space-y-6 p-4 sm:p-6 motion-safe:animate-pulse"
      role="status"
      aria-label="Loading branch information"
    >
      <div className="space-y-2">
        <div className="h-7 w-52 rounded-lg bg-surface-highlight" />
        <div className="h-4 w-80 rounded-md bg-surface-highlight" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((idx) => (
          <div key={idx} className="h-24 rounded-2xl border border-border bg-card p-4" />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="h-64 rounded-2xl border border-border bg-card p-6" />
        <div className="h-64 rounded-2xl border border-border bg-card p-6" />
      </div>
    </div>
  );
}
