'use client';
// RESPONSIBILITY: Main client orchestrator composing header, KPIs, operational pulse, leaderboard, and accessible destinations with section error boundaries.
import AdminDashboardBranchLeaderboard from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/AdminDashboardBranchLeaderboard';
import { AdminDashboardOperationsPulse } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/AdminDashboardOperationsPulse';
import { AdminDashboardOverviewDestinations } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/AdminDashboardOverviewDestinations';
import { AdminDashboardOverviewHeader } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/AdminDashboardOverviewHeader';
import { AdminDashboardOverviewKpis } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/AdminDashboardOverviewKpis';
import { AdminDashboardOverviewSectionErrorBoundary } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/AdminDashboardOverviewSectionErrorBoundary';
import { ADMIN_DASHBOARD_DESTINATIONS } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/constants/admin_dashboard_overview.constants';
import { useAdminDashboardOverviewData } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/hooks/useAdminDashboardOverviewData';
import { Armchair, Building2, RefreshCw, Users, WalletCards } from 'lucide-react';
import { useTranslations } from 'next-intl';

/**
 * Renders the canonical executive dashboard landing page for the multi-library Admin.
 * Combines multi-branch KPIs, operational pulse, benchmarking leaderboard, and workspace shortcuts.
 */
export default function AdminDashboardOverviewMain() {
  const t = useTranslations('ADMIN_DASHBOARD');
  const data = useAdminDashboardOverviewData();

  const periodLabel =
    data.timeRange === 'today'
      ? t('HORIZON_TODAY')
      : data.timeRange === 'this_week'
        ? t('HORIZON_THIS_WEEK')
        : data.timeRange === 'custom'
          ? t('HORIZON_CUSTOM_RANGE')
          : t('HORIZON_THIS_MONTH');

  const executiveKpis = [
    { id: 'kpi-branches', title: t('KPI_BRANCHES_TITLE'), periodBadge: periodLabel, value: data.rawMetrics.branches, subtext: data.rawMetrics.branchesSub, Icon: Building2, theme: 'bg-info-bg text-info-text border border-info' },
    { id: 'kpi-members', title: t('KPI_MEMBERS_TITLE'), periodBadge: periodLabel, value: data.rawMetrics.members, subtext: data.rawMetrics.membersSub, Icon: Users, theme: 'bg-success-bg text-success-text border border-success' },
    { id: 'kpi-occupancy', title: t('KPI_OCCUPANCY_TITLE'), periodBadge: periodLabel, value: data.rawMetrics.occupancy, subtext: data.rawMetrics.occupancySub, Icon: Armchair, theme: 'bg-primary-subtle text-primary-text border border-border-focus' },
    {
      id: 'kpi-revenue',
      title: data.timeRange === 'today' ? t('KPI_REVENUE_TODAY') : data.timeRange === 'this_week' ? t('KPI_REVENUE_WEEK') : data.timeRange === 'custom' ? t('KPI_REVENUE_CUSTOM') : t('KPI_REVENUE_MONTH'),
      periodBadge: periodLabel,
      value: data.dynamicRevenue.value,
      subtext: data.dynamicRevenue.subtext,
      Icon: WalletCards,
      theme: 'bg-warning-bg text-warning-text border border-warning',
    },
  ];

  return (
    <div className="w-full min-w-0 space-y-6 text-text-primary">
      {data.isError && (
        <div role="alert" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-xs text-danger-text">
          <span className="break-words">{data.errorMessage}</span>
          <button
            type="button"
            onClick={data.handleSyncOverview}
            data-testid="admin_dashboard_dashboard_overview-error-retry"
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 self-start sm:self-auto rounded-lg border border-danger bg-card px-3.5 py-2 text-xs font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('ROUTE_ERROR_RETRY')}</span>
          </button>
        </div>
      )}

      <AdminDashboardOverviewHeader
        timeRange={data.timeRange}
        customStartDate={data.customStartDate}
        customEndDate={data.customEndDate}
        isCustomRangeInvalid={data.isCustomRangeInvalid}
        isSyncing={data.isSyncing}
        onSync={data.handleSyncOverview}
        onTimeRangeChange={data.setTimeRange}
        onStartDateChange={data.setCustomStartDate}
        onEndDateChange={data.setCustomEndDate}
        onClearCustomDates={data.clearCustomDates}
      />

      <AdminDashboardOverviewSectionErrorBoundary sectionName="kpis">
        <AdminDashboardOverviewKpis kpis={executiveKpis} sectionLabel={t('KPI_SECTION_LABEL')} isLoading={data.isLoading} loadingLabel={t('LOADING_OVERVIEW_LABEL')} />
      </AdminDashboardOverviewSectionErrorBoundary>

      <AdminDashboardOverviewSectionErrorBoundary sectionName="pulse">
        <AdminDashboardOperationsPulse remoteOverview={data.remoteOverview} isLoading={data.isLoading} syncStatus={data.syncStatus} />
      </AdminDashboardOverviewSectionErrorBoundary>

      <AdminDashboardOverviewSectionErrorBoundary sectionName="leaderboard">
        <AdminDashboardBranchLeaderboard timeRange={data.timeRange} customStartDate={data.customStartDate} customEndDate={data.customEndDate} />
      </AdminDashboardOverviewSectionErrorBoundary>

      <AdminDashboardOverviewDestinations
        destinations={ADMIN_DASHBOARD_DESTINATIONS}
        sectionLabel={t('LIBRARY_DESTINATIONS')}
        openLabel={t('LIBRARY_OPEN_DESTINATION')}
        getTitle={(key) => t(`LIBRARY_${key}_TITLE`)}
        getUnavailable={(key) => t(`LIBRARY_${key}_UNAVAILABLE`)}
      />

      <aside role="status" className="sr-only">
        <h2>{t('LIBRARY_DATA_PENDING_TITLE')}</h2>
        <p>{t('LIBRARY_DATA_PENDING_DESCRIPTION')}</p>
      </aside>
    </div>
  );
}
