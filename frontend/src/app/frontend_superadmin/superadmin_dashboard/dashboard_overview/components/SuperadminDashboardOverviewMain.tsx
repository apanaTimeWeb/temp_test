'use client';
/** Responsibility: Superadmin Dashboard Main; owns the dashboard route composition boundary, global telemetry filters, and modular operational sections. */
import { useState, useMemo } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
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

import { fetchSuperadminDashboardOverview } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/api/superadmin_dashboard_overview.api';
import { SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/config/superadmin_dashboard_overview.url_config';
import type {
  SuperadminDashboardFilterState,
  SuperadminDashboardOverviewKpiCard,
  SuperadminDashboardRecentLibrary,
  SuperadminDashboardRecentBranch,
  SuperadminDashboardPendingBranchRequest,
  SuperadminDashboardPendingUpgradeRequest,
  SuperadminDashboardPlatformAlert,
  SuperadminDashboardInfrastructureHealthExtended,
  SuperadminDashboardSupportTicketItem,
  SuperadminDashboardAdminLoginRecord,
  SuperadminDashboardAuditRecord,
  SuperadminDashboardRecentActivityItem,
} from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/types/SuperadminDashboardOverviewTypes';

interface LiveDashboardPayload {
  activeLibraries?: number;
  activeSubscriptions?: number;
  totalMrrInr?: number;
  openSupportTickets?: number;
  systemHealthScore?: number;
  counts?: {
    totalLibraries?: number;
    activeLibraries?: number;
    suspendedLibraries?: number;
    totalBranches?: number;
    activeBranches?: number;
    totalAdmins?: number;
    totalStaff?: number;
    activeUsers?: number;
  };
  infraHealth?: SuperadminDashboardInfrastructureHealthExtended;
  recentLibraries?: SuperadminDashboardRecentLibrary[];
  recentBranches?: SuperadminDashboardRecentBranch[];
  pendingBranches?: SuperadminDashboardPendingBranchRequest[];
  pendingUpgrades?: SuperadminDashboardPendingUpgradeRequest[];
  alerts?: SuperadminDashboardPlatformAlert[];
  openTickets?: SuperadminDashboardSupportTicketItem[];
  adminLogins?: SuperadminDashboardAdminLoginRecord[];
  superadminActivities?: SuperadminDashboardAuditRecord[];
  recentActivities?: SuperadminDashboardRecentActivityItem[];
}

const DEFAULT_INFRA_HEALTH: SuperadminDashboardInfrastructureHealthExtended = {
  uptime: '—',
  activeUsers: 0,
  apiLatency: '—',
  lastBackup: '—',
  serverStatus: 'healthy',
  apiErrorRate: '0%',
  databaseStatus: 'healthy',
  dbConnections: '—',
  dbReadLatency: '—',
  dbWriteLatency: '—',
  backupSize: '—',
  backupStatus: 'success',
  failedJobsCount: 0,
};

const INITIAL_FILTERS: SuperadminDashboardFilterState = {
  timeRange: '30d',
  account: 'all',
  branch: 'all',
  plan: 'all',
  status: 'all',
};

export default function SuperadminDashboardOverviewMain() {
  const t = useTranslations('SUPERADMIN_DASHBOARD');
  const [filters, setFilters] = useState<SuperadminDashboardFilterState>(INITIAL_FILTERS);

  const { data: overviewEnvelope, isFetching, isError, refetch } = useQuery({
    queryKey: ['superadmin', 'dashboard', 'overview'],
    queryFn: () => fetchSuperadminDashboardOverview(),
  });

  const liveData = ((overviewEnvelope as { data?: LiveDashboardPayload } | undefined)?.data ?? overviewEnvelope ?? {}) as LiveDashboardPayload;
  const available = !isError;
  const refreshing = isFetching;

  const handleRefresh = () => {
    void refetch();
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
  };

  const counts = liveData.counts ?? {};
  const activeKpis = useMemo<SuperadminDashboardOverviewKpiCard[]>(() => [
    {
      title: 'Total Library Accounts',
      value: String(counts.totalLibraries ?? 0),
      icon: 'building',
      subtitle: 'Total created libraries',
      href: SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.LIBRARIES,
      colorTheme: 'indigo',
    },
    {
      title: 'Active Accounts',
      value: String(counts.activeLibraries ?? liveData.activeLibraries ?? 0),
      icon: 'check_circle',
      subtitle: 'Currently operational',
      href: SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.LIBRARIES,
      colorTheme: 'emerald',
    },
    {
      title: 'Suspended Accounts',
      value: String(counts.suspendedLibraries ?? 0),
      icon: 'power_off',
      subtitle: 'Blocked / compliance hold',
      href: SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.LIBRARIES,
      colorTheme: 'rose',
    },
    {
      title: 'Total Branches',
      value: String(counts.totalBranches ?? 0),
      icon: 'git_branch',
      subtitle: 'All libraries total branches',
      href: SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.BRANCHES,
      colorTheme: 'cyan',
    },
    {
      title: 'Active Branches',
      value: String(counts.activeBranches ?? 0),
      icon: 'store',
      subtitle: 'Operational branches',
      href: SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.BRANCHES,
      colorTheme: 'teal',
    },
    {
      title: 'Total Admins',
      value: String(counts.totalAdmins ?? 0),
      icon: 'shield_check',
      subtitle: 'Library Admin accounts',
      href: SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.USERS,
      colorTheme: 'purple',
    },
    {
      title: 'Total Managers / Staff',
      value: String(counts.totalStaff ?? 0),
      icon: 'user_check',
      subtitle: 'Assigned branch managers',
      href: SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.USERS,
      colorTheme: 'violet',
    },
    {
      title: 'Active Subscriptions',
      value: String(liveData.activeSubscriptions ?? 0),
      icon: 'credit_card',
      subtitle: 'Live tenant plans',
      href: SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.SUBSCRIPTIONS,
      colorTheme: 'blue',
    },
    {
      title: 'Monthly Recurring Revenue',
      value: `₹${Number(liveData.totalMrrInr ?? 0).toLocaleString('en-IN')}`,
      icon: 'indian_rupee',
      subtitle: 'Platform MRR (INR)',
      href: SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.BILLING,
      colorTheme: 'amber',
    },
    {
      title: 'Active Sessions',
      value: String(counts.activeUsers ?? 0),
      icon: 'groups',
      subtitle: 'Currently active sessions',
      href: SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.SECURITY,
      colorTheme: 'sky',
    },
    {
      title: 'Open Support Tickets',
      value: String(liveData.openSupportTickets ?? 0),
      icon: 'life_buoy',
      subtitle: 'Pending resolution',
      href: SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.SUPPORT_TICKETS,
      colorTheme: 'orange',
    },
    {
      title: 'System Health Score',
      value: `${liveData.systemHealthScore ?? 100}%`,
      icon: 'activity',
      subtitle: 'Database & API status',
      href: SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.SYSTEM_HEALTH,
      colorTheme: 'emerald',
    },
  ], [counts, liveData]);

  const activeLibraries = useMemo(() => {
    const libs = liveData.recentLibraries ?? [];
    return libs.filter((lib) => {
      if (filters.plan !== 'all' && lib.plan.toLowerCase() !== filters.plan.toLowerCase()) return false;
      if (filters.status !== 'all' && lib.status.toLowerCase() !== filters.status.toLowerCase()) return false;
      return true;
    });
  }, [liveData.recentLibraries, filters]);

  return (
    <main className="w-full max-w-full min-w-0 pb-12">
      {/* ─── Hero / Header Banner ─── */}
      <div className="w-full max-w-full min-w-0 rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card motion-safe:transition-all mb-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          {/* Left: Titles & Meta Chips */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-success-bg text-success border border-border">
                <span className="w-1.5 h-1.5 rounded-full bg-success motion-safe:animate-pulse" />
                Live Telemetry
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-info-bg text-info border border-border">
                <ShieldCheck size={11} className="text-info" />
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
              className="inline-flex items-center gap-1.5 min-h-10 px-3.5 rounded-xl border border-border bg-input text-xs font-semibold text-secondary hover:text-primary hover:bg-surface-hover motion-safe:transition-all shadow-card motion-safe:active:scale-95 cursor-pointer"
            >
              <RefreshCw size={14} className={`text-primary ${refreshing ? 'motion-safe:animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            <Link
              href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.AUDIT_LOGS}
              className="inline-flex items-center gap-1.5 min-h-10 px-3.5 rounded-xl border border-border bg-input text-xs font-semibold text-secondary hover:text-primary hover:bg-surface-hover motion-safe:transition-all shadow-card motion-safe:active:scale-95 cursor-pointer"
              data-testid="superadmin-dashboard-dashboard_overview-link-1"
            >
              <Activity size={14} className="text-primary" />
              <span>{t('COPY.VIEW_AUDIT_LOGS')}</span>
            </Link>

            <Link
              href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.LIBRARIES_ONBOARDING}
              className="inline-flex items-center gap-1.5 min-h-10 px-4 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-card motion-safe:transition-all motion-safe:hover:scale-[1.02] cursor-pointer"
            >
              <Building2 size={15} className="text-on-primary" />
              <span>Onboard Tenant</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Preview / Contract Status Alert */}
      {!available && (
        <div
          data-testid="dashboard-overview-api-unavailable"
          className="mb-6 rounded-xl border border-border bg-warning-bg p-4 text-xs sm:text-sm text-warning flex items-center justify-between gap-3 shadow-card"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertCircle size={17} className="text-warning shrink-0" />
            <div className="min-w-0">
              <span className="font-bold text-warning mr-2">{t('COPY.DASHBOARD_READ_CONTRACT_UNAVAILABLE_TITLE')}:</span>
              <span className="text-warning opacity-90">{t('COPY.DASHBOARD_READ_CONTRACT_UNAVAILABLE_MESSAGE')}</span>
            </div>
          </div>
          <span className="shrink-0 px-2 py-0.5 rounded-md text-[11px] font-bold bg-warning-bg text-warning border border-border">
            Preview Mode
          </span>
        </div>
      )}

      {/* ─── Metric Dimension & Time Range Filters ─── */}
      <SuperadminDashboardOverviewFiltersBar
        filters={filters}
        onChange={setFilters}
        onReset={handleResetFilters}
      />

      {/* ─── 12 Top KPI Cards Grid (Clickable to detailed listings) ─── */}
      <SuperadminDashboardOverviewTopKpis cards={activeKpis} />

      {/* ─── Pending Requests: Branch Creation & Upgrade Requests ─── */}
      <SuperadminDashboardOverviewPendingRequests
        branchRequests={liveData.pendingBranches ?? []}
        upgradeRequests={liveData.pendingUpgrades ?? []}
      />

      {/* ─── Critical Operational Alerts (Payment Failures, Expiring Subs, Failed Logins, Job Failures) ─── */}
      <SuperadminDashboardOverviewCriticalAlerts alerts={liveData.alerts ?? []} />

      {/* ─── Infrastructure Health (Server, DB, Backup) & Open Support Tickets with SLA ─── */}
      <SuperadminDashboardOverviewInfrastructureHealth
        health={liveData.infraHealth ?? DEFAULT_INFRA_HEALTH}
        tickets={liveData.openTickets ?? []}
      />

      {/* ─── Latest Admin Logins & Root SuperAdmin Activity Audit ─── */}
      <SuperadminDashboardOverviewRecentActivityAudit
        adminLogins={liveData.adminLogins ?? []}
        superadminActivities={liveData.superadminActivities ?? []}
      />

      {/* ─── Recent Tables: Recent Libraries & Recently Created Branches ─── */}
      <section className="space-y-6 mb-6" aria-label="Tenant Registrations and Branch Deployments">
        <SuperadminDashboardOverviewRecentLibrariesTable data={activeLibraries} />
        <SuperadminDashboardOverviewRecentBranchesTable branches={liveData.recentBranches ?? []} />
      </section>

      {/* ─── Platform Activity Event Stream ─── */}
      <section aria-label="Platform Event Audit Log">
        <SuperadminDashboardOverviewRecentActivityFeed items={liveData.recentActivities ?? []} />
      </section>
    </main>
  );
}
