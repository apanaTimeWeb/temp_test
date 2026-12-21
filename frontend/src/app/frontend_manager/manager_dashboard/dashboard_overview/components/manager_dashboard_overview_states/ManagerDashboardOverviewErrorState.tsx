'use client';
// RESPONSIBILITY: Render the dashboard overview error state component within the components feature. It does not own backend persistence or cross-feature business logic.
// RESPONSIBILITY: Render the dashboard overview error state component within the components feature. It does not own backend persistence or cross-feature business logic.
import type { ManagerDashboardOverviewErrorStateProps } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/types/ManagerDashboardOverviewComponentTypes';
import { useTranslations } from 'next-intl';
export type { ManagerDashboardOverviewErrorStateProps };


export function ManagerDashboardOverviewErrorState({ message, onRetry }: ManagerDashboardOverviewErrorStateProps) {
  const tManagerUi = useTranslations('manager.manager_dashboard.ui');
  return (
    <div className="rounded-xl border border-border bg-card p-6 text-center space-y-3 shadow-card" role="alert">
      <h2 className="text-lg font-bold text-text-primary">{tManagerUi('dashboard_unavailable')}</h2>
      <p className="text-sm text-text-secondary">{message}</p>
      {onRetry ? (
        <button
          type="button"
          className="inline-flex min-h-11 items-center justify-center rounded-xl border border-primary bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:opacity-95 motion-safe:transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          onClick={onRetry}
        >
          {tManagerUi('retry')}
        </button>
      ) : null}
    </div>
  );
}
