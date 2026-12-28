'use client';
// RESPONSIBILITY: Renders the Superadmin Dashboard Overview layout with section error boundaries, semantic tokens, and EN/HI i18n.
import Link from 'next/link';
import { Activity, LayoutDashboard, ShieldCheck, RefreshCw, AlertCircle, Building2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import SuperadminDashboardOverviewFiltersBar from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/components/SuperadminDashboardOverviewFiltersBar';
import SuperadminDashboardOverviewTopKpis from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/components/SuperadminDashboardOverviewTopKpis';
import SuperadminDashboardOverviewPendingRequests from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/components/SuperadminDashboardOverviewPendingRequests';
import SuperadminDashboardOverviewCriticalAlerts from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/components/SuperadminDashboardOverviewCriticalAlerts';
import SuperadminDashboardOverviewInfrastructureHealth from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/components/SuperadminDashboardOverviewInfrastructureHealth';
import SuperadminDashboardOverviewRecentActivityAudit from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/components/SuperadminDashboardOverviewRecentActivityAudit';
import SuperadminDashboardOverviewRecentLibrariesTable from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/components/SuperadminDashboardOverviewRecentLibrariesTable';
import SuperadminDashboardOverviewRecentBranchesTable from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/components/SuperadminDashboardOverviewRecentBranchesTable';
import SuperadminDashboardOverviewRecentActivityFeed from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/components/SuperadminDashboardOverviewRecentActivityFeed';
import SuperadminDashboardOverviewSectionBoundary from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/components/SuperadminDashboardOverviewSectionBoundary';

import { SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/config/superadmin_dashboard_overview.url_config';
import { useSuperadminDashboardOverview } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/hooks/useSuperadminDashboardOverview';
import { useSuperadminDashboardOverviewAvailability } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/hooks/useSuperadminDashboardOverviewAvailability';

export default function SuperadminDashboardOverviewMain() {
  const t = useTranslations('SUPERADMIN_DASHBOARD');
  const { available: contractAvailable } = useSuperadminDashboardOverviewAvailability();
  const {
    filters, setFilters, loginRole, setLoginRole, liveData, infraHealth, activeKpis, activeLibraries, activeBranches,
    activePendingBranches, activePendingUpgrades, activeAlerts, activeTickets,
    accountOptions, branchOptions, planOptions, hasQueryError, refreshing,
    handleRefresh, handleResetFilters,
  } = useSuperadminDashboardOverview();

  const available = contractAvailable && !hasQueryError;
  const errTitle = t('COPY.SECTION_ERROR_TITLE');
  const errMsg = t('COPY.SECTION_ERROR_MESSAGE');
  const retryLbl = t('COPY.RETRY_MODULE_ROUTE');

  return (
    <main className="w-full max-w-full min-w-0 pb-12">
      {/* Hero / Header Banner */}
      <div className="w-full max-w-full min-w-0 rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card motion-safe:transition-all mb-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-badge font-semibold bg-success-bg text-success-text border border-border">
                <span className="w-1.5 h-1.5 rounded-full bg-success motion-safe:animate-pulse" aria-hidden="true" />
                {t('COPY.LIVE_TELEMETRY')}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-badge font-semibold bg-info-bg text-info-text border border-border">
                <ShieldCheck size={11} className="text-info-text" aria-hidden="true" />
                {t('COPY.SUPERADMIN_SCOPE')}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-text-primary flex items-center gap-2.5">
              <LayoutDashboard className="text-primary-text shrink-0" size={28} aria-hidden="true" />
              {t('COPY.PLATFORM_OVERVIEW')}
            </h1>
            <p className="text-xs sm:text-sm text-text-secondary max-w-2xl leading-relaxed">
              {t('COPY.HERO_SUBTITLE')}
            </p>
          </div>

          <div className="flex items-center flex-wrap gap-2.5 sm:self-start lg:self-center">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 min-h-11 px-3.5 rounded-xl border border-border bg-input text-xs font-semibold text-text-secondary hover:text-primary-text hover:bg-surface-hover motion-safe:transition-all shadow-card motion-safe:active:scale-95 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={14} className={`text-primary-text ${refreshing ? 'motion-safe:animate-spin' : ''}`} aria-hidden="true" />
              <span>{t('COPY.BTN_REFRESH')}</span>
            </button>
            <Link
              href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.AUDIT_LOGS}
              className="inline-flex items-center gap-1.5 min-h-11 px-3.5 rounded-xl border border-border bg-input text-xs font-semibold text-text-secondary hover:text-primary-text hover:bg-surface-hover motion-safe:transition-all shadow-card motion-safe:active:scale-95 cursor-pointer"
              data-testid="superadmin-dashboard-dashboard_overview-link-1"
            >
              <Activity size={14} className="text-primary-text" aria-hidden="true" />
              <span>{t('COPY.VIEW_AUDIT_LOGS')}</span>
            </Link>
            <Link
              href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.LIBRARIES}
              className="inline-flex items-center gap-1.5 min-h-11 px-4 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-card motion-safe:transition-all motion-safe:hover:scale-105 cursor-pointer"
            >
              <Building2 size={15} className="text-on-primary" aria-hidden="true" />
              <span>{t('COPY.BTN_ONBOARD_TENANT')}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* API Error / Contract Status Alert */}
      {!available && (
        <div
          data-testid="dashboard-overview-api-unavailable"
          className="mb-6 rounded-xl border border-border bg-danger-bg p-4 text-xs sm:text-sm text-danger-text flex flex-wrap items-center justify-between gap-3 shadow-card"
          role="alert"
          aria-live="polite"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertCircle size={17} className="text-danger-text shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <span className="font-bold text-danger-text mr-2">{t('COPY.DASHBOARD_READ_CONTRACT_UNAVAILABLE_TITLE')}:</span>
              <span className="text-danger-text">{t('COPY.DASHBOARD_READ_CONTRACT_UNAVAILABLE_MESSAGE')}</span>
            </div>
          </div>
          {hasQueryError && (
            <button type="button" onClick={handleRefresh} className="inline-flex min-h-11 items-center shrink-0 px-3.5 py-2 rounded-lg text-xs font-bold bg-card text-text-primary border border-border hover:bg-surface-hover cursor-pointer">
              {t('COPY.BTN_RETRY_TELEMETRY')}
            </button>
          )}
        </div>
      )}

      <SuperadminDashboardOverviewFiltersBar
        filters={filters}
        onChange={setFilters}
        onReset={handleResetFilters}
        accountOptions={accountOptions}
        branchOptions={branchOptions}
        planOptions={planOptions}
      />

      <SuperadminDashboardOverviewSectionBoundary sectionName="top-kpis" title={errTitle} message={errMsg} retryLabel={retryLbl}>
        <SuperadminDashboardOverviewTopKpis cards={activeKpis} />
      </SuperadminDashboardOverviewSectionBoundary>

      <SuperadminDashboardOverviewSectionBoundary sectionName="pending-requests" title={errTitle} message={errMsg} retryLabel={retryLbl}>
        <SuperadminDashboardOverviewPendingRequests branchRequests={activePendingBranches} upgradeRequests={activePendingUpgrades} />
      </SuperadminDashboardOverviewSectionBoundary>

      <SuperadminDashboardOverviewSectionBoundary sectionName="critical-alerts" title={errTitle} message={errMsg} retryLabel={retryLbl}>
        <SuperadminDashboardOverviewCriticalAlerts alerts={activeAlerts} />
      </SuperadminDashboardOverviewSectionBoundary>

      <SuperadminDashboardOverviewSectionBoundary sectionName="infra-health" title={errTitle} message={errMsg} retryLabel={retryLbl}>
        <SuperadminDashboardOverviewInfrastructureHealth health={infraHealth} tickets={activeTickets} totalOpenTickets={liveData.openSupportTickets} />
      </SuperadminDashboardOverviewSectionBoundary>

      <SuperadminDashboardOverviewSectionBoundary sectionName="activity-audit" title={errTitle} message={errMsg} retryLabel={retryLbl}>
        <SuperadminDashboardOverviewRecentActivityAudit adminLogins={liveData.adminLogins ?? []} superadminActivities={liveData.superadminActivities ?? []} roleFilter={loginRole} onRoleFilterChange={setLoginRole} />
      </SuperadminDashboardOverviewSectionBoundary>

      <SuperadminDashboardOverviewSectionBoundary sectionName="recent-tables" title={errTitle} message={errMsg} retryLabel={retryLbl}>
        <section className="space-y-6 mb-6" aria-label="Tenant Registrations and Branch Deployments">
          <SuperadminDashboardOverviewRecentLibrariesTable data={activeLibraries} />
          <SuperadminDashboardOverviewRecentBranchesTable branches={activeBranches} />
        </section>
      </SuperadminDashboardOverviewSectionBoundary>

      <SuperadminDashboardOverviewSectionBoundary sectionName="activity-feed" title={errTitle} message={errMsg} retryLabel={retryLbl}>
        <section aria-label="Platform Event Audit Log">
          <SuperadminDashboardOverviewRecentActivityFeed items={liveData.recentActivities ?? []} />
        </section>
      </SuperadminDashboardOverviewSectionBoundary>
    </main>
  );
}
