'use client';

/** Layout-matching skeleton for the manager finance renewals page. */
export function ManagerFinanceRenewalsLoadingState() {
  return (
    <div
      className="space-y-6 p-4 md:p-6 motion-safe:animate-pulse"
      role="status"
      aria-busy="true"
      aria-label="Loading renewals queue"
    >
      {/* Header skeleton */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-7 w-40 rounded-md bg-surface-muted" />
          <div className="h-4 w-72 max-w-full rounded-md bg-surface-muted" />
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="h-11 w-24 rounded-lg bg-surface-muted" />
          <div className="h-11 w-24 rounded-lg bg-surface-muted" />
          <div className="h-11 w-28 rounded-lg bg-surface-muted" />
        </div>
      </div>

      {/* Time horizon bar skeleton */}
      <div className="h-14 w-full rounded-xl border border-border bg-card" />

      {/* Alert banner skeleton */}
      <div className="h-16 w-full rounded-xl border border-border bg-card" />

      {/* Filter bar skeleton */}
      <div className="h-16 w-full rounded-xl border border-border bg-card" />

      {/* Table card skeleton */}
      <div className="rounded-xl border border-border bg-card p-4 space-y-3">
        <div className="h-10 w-full rounded-md bg-surface-muted" />
        <div className="h-12 w-full rounded-md bg-surface-muted" />
        <div className="h-12 w-full rounded-md bg-surface-muted" />
        <div className="h-12 w-full rounded-md bg-surface-muted" />
        <div className="h-12 w-full rounded-md bg-surface-muted" />
      </div>
    </div>
  );
}
