'use client';
// RESPONSIBILITY: Renders layout-matching skeleton UI for daily settlement initial loading.

import { useTranslations } from 'next-intl';

/** Layout-matching skeleton for the manager accounts daily settlement page. */
export function ManagerAccountsDailySettlementLoadingState() {
  const tManagerUi = useTranslations('manager.manager_daily_settlement.ui');

  return (
    <div
      className="space-y-6 p-4 md:p-6 motion-safe:animate-pulse"
      role="status"
      aria-busy="true"
      aria-label={tManagerUi('loading_daily_settlements')}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-7 w-52 rounded-md bg-skeleton-base" />
          <div className="h-4 w-72 max-w-full rounded-md bg-skeleton-base" />
        </div>
        <div className="h-11 w-36 rounded-lg bg-skeleton-base" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="min-h-28 rounded-xl border border-border bg-card" />
        <div className="min-h-28 rounded-xl border border-border bg-card" />
        <div className="min-h-28 rounded-xl border border-border bg-card" />
        <div className="min-h-28 rounded-xl border border-border bg-card" />
      </div>

      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        <div className="min-h-10 w-full rounded-md bg-skeleton-base" />
        <div className="min-h-12 w-full rounded-md bg-skeleton-base" />
        <div className="min-h-12 w-full rounded-md bg-skeleton-base" />
        <div className="min-h-12 w-full rounded-md bg-skeleton-base" />
      </div>
    </div>
  );
}
