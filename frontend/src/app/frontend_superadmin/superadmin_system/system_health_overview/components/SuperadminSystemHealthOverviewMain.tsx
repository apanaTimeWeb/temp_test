'use client';

import { useSuperadminSystemHealthOverview } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/hooks/useSuperadminSystemHealthOverview';
import SuperadminSystemHealthOverviewHeaderStatus from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthOverviewHeaderStatus';
import SuperadminSystemHealthOverviewDashboardSections from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthOverviewDashboardSections';
import { SuperadminSystemHealthOverviewSectionBoundary } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthOverviewSectionBoundary';
import type { ServiceNode } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthOverviewServicesTable';

export default function SuperadminSystemHealthOverviewMain() {
  const {
    autoRefreshInterval,
    setAutoRefreshInterval,
    lastUpdated,
    refreshTrigger,
    isRefreshing,
    error,
    remoteHealth,
    handleRefresh,
    runDiagnostics,
    executeAction,
  } = useSuperadminSystemHealthOverview();

  const remoteServices = Array.isArray(remoteHealth?.services) ? (remoteHealth.services as ServiceNode[]) : [];

  return (
    <div className="sa-page-animate pb-16 min-w-0 max-w-full">
      {error && (
        <div role="alert" className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-danger-border bg-danger-bg px-4 py-3 text-xs text-danger-text">
          <span>{error}</span>
          <button
            type="button"
            onClick={handleRefresh}
            className="shrink-0 rounded-lg border border-danger-border bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}
      <SuperadminSystemHealthOverviewSectionBoundary sectionName="System Health Header">
        <SuperadminSystemHealthOverviewHeaderStatus
          onRefresh={handleRefresh}
          onRunDiagnostics={runDiagnostics}
          lastUpdated={lastUpdated}
          isRefreshing={isRefreshing}
          autoRefreshInterval={autoRefreshInterval}
          setAutoRefreshInterval={setAutoRefreshInterval}
          services={remoteServices}
          remoteHealth={remoteHealth}
        />
      </SuperadminSystemHealthOverviewSectionBoundary>
      <SuperadminSystemHealthOverviewSectionBoundary sectionName="System Health Dashboard">
        <SuperadminSystemHealthOverviewDashboardSections
          refreshTrigger={refreshTrigger}
          remoteHealth={remoteHealth}
          onRefresh={handleRefresh}
          onExecuteAction={executeAction}
        />
      </SuperadminSystemHealthOverviewSectionBoundary>
    </div>
  );
}
