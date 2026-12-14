'use client';
// RESPONSIBILITY: Render a layout-matching skeleton UI for dashboard reports with explicit minimum dimensions (CLS < 0.1).

import { useTranslations } from 'next-intl';

export function ManagerDashboardReportsLoadingState() {
  const tManagerUi = useTranslations('manager.manager_reports.ui');

  return (
    <div
      className="mgr-page space-y-6 min-h-96"
      role="status"
      aria-live="polite"
      aria-label={tManagerUi('loading_reports')}
      data-testid="manager-reports-loading-skeleton"
    >
      <div className="rounded-xl border border-border bg-card p-6 min-h-36 space-y-4">
        <div className="h-5 w-44 rounded-md bg-skeleton-base motion-safe:animate-pulse" />
        <div className="h-8 w-72 max-w-full rounded-md bg-skeleton-base motion-safe:animate-pulse" />
        <div className="h-4 w-96 max-w-full rounded-md bg-skeleton-base motion-safe:animate-pulse" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((slot) => (
          <div key={slot} className="rounded-xl border border-border bg-card p-5 min-h-32 space-y-3">
            <div className="h-10 w-10 rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
            <div className="h-4 w-24 rounded bg-skeleton-base motion-safe:animate-pulse" />
            <div className="h-7 w-20 rounded bg-skeleton-base motion-safe:animate-pulse" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-border bg-card p-6 min-h-64 bg-skeleton-base motion-safe:animate-pulse" />
        <div className="rounded-xl border border-border bg-card p-6 min-h-64 bg-skeleton-base motion-safe:animate-pulse" />
      </div>
    </div>
  );
}
