'use client';
// RESPONSIBILITY: Layout-matching loading skeleton for Collect Fee to prevent CLS.

/** Renders a layout-matching skeleton while the fee collection workspace loads. */
export function ManagerFinanceCollectFeeLoadingState() {
  return (
    <div className="space-y-6 w-full max-w-full min-w-0" role="status" aria-busy="true" data-testid="manager_finance_collect_fee-loading-state">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="h-8 w-56 rounded-lg bg-surface motion-safe:animate-pulse" />
        <div className="h-10 w-36 rounded-xl bg-surface motion-safe:animate-pulse" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 min-h-96 rounded-2xl border border-border bg-card p-6 shadow-card space-y-4">
          <div className="h-11 w-full rounded-xl bg-surface motion-safe:animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {['cf-1', 'cf-2', 'cf-3', 'cf-4'].map((key) => (
              <div key={key} className="h-14 rounded-xl bg-surface motion-safe:animate-pulse" />
            ))}
          </div>
        </div>
        <div className="min-h-80 rounded-2xl border border-border bg-card p-6 shadow-card space-y-4">
          <div className="h-6 w-40 rounded bg-surface motion-safe:animate-pulse" />
          <div className="h-40 rounded-xl bg-surface motion-safe:animate-pulse" />
          <div className="h-11 rounded-xl bg-surface motion-safe:animate-pulse" />
        </div>
      </div>
    </div>
  );
}
