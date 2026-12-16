'use client';
// RESPONSIBILITY: Renders the Superadmin Dashboard Overview layout and composes child telemetry sections using hook-provided state.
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

import { SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/config/superadmin_dashboard_overview.url_config';
import { useSuperadminDashboardOverview } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/hooks/useSuperadminDashboardOverview';
import { useSuperadminDashboardOverviewAvailability } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/hooks/useSuperadminDashboardOverviewAvailability';

/**
 * @description Pure presentation orchestrator for Superadmin Dashboard Overview.
 * @dependencies Consumes useSuperadminDashboardOverview and useSuperadminDashboardOverviewAvailability.
 */
export default function SuperadminDashboardOverviewMain() {
  const t = useTranslations('SUPERADMIN_DASHBOARD');
  const { available: contractAvailable } = useSuperadminDashboardOverviewAvailability();
  const {
    filters,
    setFilters,
    liveData,
    infraHealth,
    activeKpis,
    activeLibraries,
    activeBranches,
    activePendingBranches,
    activePendingUpgrades,
    activeAlerts,
    activeTickets,
    accountOptions,
    branchOptions,
    planOptions,
    hasQueryError,
    refreshing,
    handleRefresh,
    handleResetFilters,
  } = useSuperadminDashboardOverview();

  const available = contractAvailable && !hasQueryError;

  return (
    <main className="w-full max-w-full min-w-0 pb-12">
      {/* ─── Hero / Header Banner ─── */}
      <div className="w-full max-w-full min-w-0 rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card motion-safe:transition-all mb-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          {/* Left: Titles & Meta Chips */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-badge font-semibold bg-success-bg text-success-text border border-border">
                <span className="w-1.5 h-1.5 rounded-full bg-success motion-safe:animate-pulse" />
                Live Telemetry
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-badge font-semibold bg-info-bg text-info-text border border-border">
                <ShieldCheck size={11} className="text-info-text" />
                Super Admin Scope
              </span>
            </div>

            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-text-primary flex items-center gap-2.5">
                <LayoutDashboard className="text-primary-text shrink-0" size={28} />
                {t('COPY.PLATFORM_OVERVIEW')}
              </h1>
            </div>

            <p className="text-xs sm:text-sm text-secondary max-w-2xl leading-relaxed">
              Global management console monitoring multi-tenant infrastructure, active subscriptions, revenue metrics, and system security health.
            </p>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center flex-wrap gap-2.5 sm:self-start lg:self-center">
            <button
              type="button"
              onClick={handleRefresh}
              title="Refresh telemetry metrics"
              className="inline-flex items-center gap-1.5 min-h-10 px-3.5 rounded-xl border border-border bg-input text-xs font-semibold text-secondary hover:text-primary-text hover:bg-surface-hover motion-safe:transition-all shadow-card motion-safe:active:scale-95 cursor-pointer"
            >
              <RefreshCw size={14} className={`text-primary-text ${refreshing ? 'motion-safe:animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            <Link
              href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.AUDIT_LOGS}
              className="inline-flex items-center gap-1.5 min-h-10 px-3.5 rounded-xl border border-border bg-input text-xs font-semibold text-secondary hover:text-primary-text hover:bg-surface-hover motion-safe:transition-all shadow-card motion-safe:active:scale-95 cursor-pointer"
              data-testid="superadmin-dashboard-dashboard_overview-link-1"
            >
              <Activity size={14} className="text-primary-text" />
              <span>{t('COPY.VIEW_AUDIT_LOGS')}</span>
            </Link>

            <Link
              href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.LIBRARIES_ONBOARDING}
              className="inline-flex items-center gap-1.5 min-h-10 px-4 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-card motion-safe:transition-all motion-safe:hover:scale-105 cursor-pointer"
            >
              <Building2 size={15} className="text-on-primary" />
              <span>Onboard Tenant</span>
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
            <AlertCircle size={17} className="text-danger-text shrink-0" />
            <div className="min-w-0">
              <span className="font-bold text-danger-text mr-2">{t('COPY.DASHBOARD_READ_CONTRACT_UNAVAILABLE_TITLE')}:</span>
              <span className="text-danger-text opacity-90">{t('COPY.DASHBOARD_READ_CONTRACT_UNAVAILABLE_MESSAGE')}</span>
            </div>
          </div>
          {hasQueryError && (
            <button
              type="button"
              onClick={handleRefresh}
              className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold bg-surface text-text-primary border border-border hover:bg-surface-hover cursor-pointer"
            >
              Retry Telemetry
            </button>
          )}
        </div>
      )}

      {/* ─── Metric Dimension & Time Range Filters ─── */}
      <SuperadminDashboardOverviewFiltersBar
        filters={filters}
        onChange={setFilters}
        onReset={handleResetFilters}
        accountOptions={accountOptions}
        branchOptions={branchOptions}
        planOptions={planOptions}
      />

      {/* ─── 12 Top KPI Cards Grid (Clickable to detailed listings) ─── */}
      <SuperadminDashboardOverviewTopKpis cards={activeKpis} />

      {/* ─── Pending Requests: Branch Creation & Upgrade Requests ─── */}
      <SuperadminDashboardOverviewPendingRequests
        branchRequests={activePendingBranches}
        upgradeRequests={activePendingUpgrades}
      />

      {/* ─── Critical Operational Alerts (Payment Failures, Expiring Subs, Failed Logins, Job Failures) ─── */}
      <SuperadminDashboardOverviewCriticalAlerts alerts={activeAlerts} />

      {/* ─── Infrastructure Health (Server, DB, Backup) & Open Support Tickets with SLA ─── */}
      <SuperadminDashboardOverviewInfrastructureHealth
        health={infraHealth}
        tickets={activeTickets}
      />

      {/* ─── Latest Admin Logins & Root SuperAdmin Activity Audit ─── */}
      <SuperadminDashboardOverviewRecentActivityAudit
        adminLogins={liveData.adminLogins ?? []}
        superadminActivities={liveData.superadminActivities ?? []}
      />

      {/* ─── Recent Tables: Recent Libraries & Recently Created Branches ─── */}
      <section className="space-y-6 mb-6" aria-label="Tenant Registrations and Branch Deployments">
        <SuperadminDashboardOverviewRecentLibrariesTable data={activeLibraries} />
        <SuperadminDashboardOverviewRecentBranchesTable branches={activeBranches} />
      </section>

      {/* ─── Platform Activity Event Stream ─── */}
      <section aria-label="Platform Event Audit Log">
        <SuperadminDashboardOverviewRecentActivityFeed items={liveData.recentActivities ?? []} />
      </section>
    </main>
  );
}
