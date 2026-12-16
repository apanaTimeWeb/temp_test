'use client';

/** Layout-matching skeleton for the manager finance fines & payments page. */
export function ManagerFinanceFinesPaymentsLoadingState() {
  return (
    <div
      className="space-y-6 p-4 md:p-6 motion-safe:animate-pulse"
      role="status"
      aria-busy="true"
      aria-label="Loading fines and payments"
    >
      {/* Header banner skeleton */}
      <div className="h-24 w-full rounded-xl border border-border bg-card" />

      {/* Tabs & time horizon bar skeleton */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="h-11 w-72 max-w-full rounded-lg bg-skeleton-base" />
        <div className="h-11 w-64 max-w-full rounded-lg bg-skeleton-base" />
      </div>

      {/* KPI cards skeleton */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="h-24 rounded-xl border border-border bg-card" />
        <div className="h-24 rounded-xl border border-border bg-card" />
        <div className="h-24 rounded-xl border border-border bg-card" />
        <div className="h-24 rounded-xl border border-border bg-card" />
      </div>

      {/* Filter bar + Table card skeleton */}
      <div className="rounded-xl border border-border bg-card p-4 space-y-3">
        <div className="h-11 w-full rounded-md bg-skeleton-base" />
        <div className="h-12 w-full rounded-md bg-skeleton-base" />
        <div className="h-12 w-full rounded-md bg-skeleton-base" />
        <div className="h-12 w-full rounded-md bg-skeleton-base" />
      </div>
    </div>
  );
}
