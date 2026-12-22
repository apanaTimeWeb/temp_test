'use client';
// RESPONSIBILITY: Render the recovery fallback for errors in the components feature. It does not own backend persistence or cross-feature business logic.

// RESPONSIBILITY: Render the recovery fallback for errors in the components feature. It does not own backend persistence or cross-feature business logic.
import type { ManagerDashboardOverviewErrorFallbackProps } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/types/ManagerDashboardOverviewComponentTypes';
import { useTranslations } from 'next-intl';
export type { ManagerDashboardOverviewErrorFallbackProps };



export function ManagerDashboardOverviewErrorFallback({ onRetry }: ManagerDashboardOverviewErrorFallbackProps) {
  const tManagerErrors = useTranslations('manager.manager_dashboard.errors');

  return (
    <section className="flex flex-col items-center justify-center space-y-4 rounded-lg border border-border bg-card p-8 text-center" role="alert">
      <h2 className="text-xl font-semibold text-danger-text">{tManagerErrors('MODULE_ERROR_TITLE')}</h2>
      <p className="max-w-prose text-text-secondary">{tManagerErrors('GENERIC_BODY')}</p>
      <button type="button" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-primary bg-primary px-5 py-2 text-sm font-semibold text-on-primary hover:opacity-95 motion-safe:transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" onClick={onRetry}>
        {tManagerErrors('RETRY')}
      </button>
    </section>
  );
}
