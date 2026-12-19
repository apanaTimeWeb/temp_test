'use client';

// RESPONSIBILITY: Matching reduced-motion-safe skeleton for billing_revenue_reports (CLS < 0.1).
const KPI_KEYS = ['k1', 'k2', 'k3', 'k4'] as const;
const ROW_KEYS = ['r1', 'r2', 'r3', 'r4'] as const;

export function SuperadminBillingRevenueReportsSkeleton({ label }: { label: string }) {
  return (
    <div className="space-y-6 min-h-96" role="status" aria-busy="true" aria-label={label}>
      <div className="h-12 w-full rounded-xl border border-border bg-skeleton-base motion-safe:animate-pulse motion-reduce:animate-none" />
      <div className="h-24 w-full rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse motion-reduce:animate-none" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {KPI_KEYS.map((key) => (
          <div key={key} className="h-28 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse motion-reduce:animate-none" />
        ))}
      </div>
      <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
        {ROW_KEYS.map((key) => (
          <div key={key} className="h-10 w-full rounded-lg bg-skeleton-base motion-safe:animate-pulse motion-reduce:animate-none" />
        ))}
      </div>
    </div>
  );
}
