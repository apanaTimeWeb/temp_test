'use client';

import { useTranslations } from 'next-intl';

/** Layout-matching skeleton for the manager finance trust scores page. */
export function ManagerFinanceTrustScoresLoadingState() {
  const tManagerUi = useTranslations('manager.manager_trust_scores.ui');
  return (
    <div
      className="space-y-6 p-4 md:p-6 motion-safe:animate-pulse"
      role="status"
      aria-busy="true"
      aria-label={tManagerUi('loading_trust_scores_label')}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-7 w-44 rounded-md bg-skeleton-base" />
          <div className="h-4 w-72 max-w-full rounded-md bg-skeleton-base" />
        </div>
        <div className="h-11 w-48 rounded-lg bg-skeleton-base" />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-3">
        <div className="h-28 rounded-2xl border border-border bg-card" />
        <div className="h-28 rounded-2xl border border-border bg-card" />
        <div className="h-28 rounded-2xl border border-border bg-card" />
      </div>

      <div className="rounded-xl border border-border bg-card p-4 space-y-3">
        <div className="h-11 w-full rounded-md bg-skeleton-base" />
        <div className="h-12 w-full rounded-md bg-skeleton-base" />
        <div className="h-12 w-full rounded-md bg-skeleton-base" />
        <div className="h-12 w-full rounded-md bg-skeleton-base" />
      </div>
    </div>
  );
}
