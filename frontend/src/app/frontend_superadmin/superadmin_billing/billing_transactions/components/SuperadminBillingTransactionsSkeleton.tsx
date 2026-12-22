'use client';

// RESPONSIBILITY: Matching reduced-motion-safe skeleton for billing_transactions ledger (CLS < 0.1).
const ROW_KEYS = ['r1', 'r2', 'r3', 'r4', 'r5'] as const;

export function SuperadminBillingTransactionsSkeleton({ label }: { label: string }) {
  return (
    <div className="space-y-6 min-h-96" role="status" aria-busy="true" aria-label={label}>
      <div className="h-12 w-full rounded-xl border border-border bg-skeleton-base motion-safe:animate-pulse motion-reduce:animate-none" />
      <div className="h-24 w-full rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse motion-reduce:animate-none" />
      <div className="h-14 w-full rounded-xl border border-border bg-skeleton-base motion-safe:animate-pulse motion-reduce:animate-none" />
      <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
        {ROW_KEYS.map((key) => (
          <div key={key} className="h-10 w-full rounded-lg bg-skeleton-base motion-safe:animate-pulse motion-reduce:animate-none" />
        ))}
      </div>
    </div>
  );
}
