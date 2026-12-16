// RESPONSIBILITY: Fetch, filter, and derive KPI and activity view models for Superadmin Dashboard Overview.
// DATA FLOW: API (fetchSuperadminDashboardOverview) -> TanStack Query (SUPERADMIN_DASHBOARD_OVERVIEW_QUERY_KEYS) -> useSuperadminDashboardOverview -> SuperadminDashboardOverviewMain.
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocale } from 'next-intl';

import { fetchSuperadminDashboardOverview } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/api/superadmin_dashboard_overview.api';
import { SUPERADMIN_DASHBOARD_OVERVIEW_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/api/superadmin_dashboard_overview.query_keys';
import { SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/config/superadmin_dashboard_overview.url_config';
import {
  SUPERADMIN_DASHBOARD_DEFAULT_INFRA_HEALTH,
  SUPERADMIN_DASHBOARD_INITIAL_FILTERS,
} from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/constants/SuperadminDashboardOverviewStaticConstants';
import { FormatCurrency } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/utils/SuperadminDashboardOverviewFormatters';
import type {
  SuperadminDashboardFilterState,
  SuperadminDashboardOverviewKpiCard,
  SuperadminDashboardOverviewLivePayload,
} from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/types/SuperadminDashboardOverviewTypes';

/**
 * @description Manages live telemetry query state, dimension filters, and derived KPI cards for dashboard overview.
 * @dependencies Requires TanStack QueryClientProvider and next-intl locale context.
 * @edge-case Falls back to zeroed counters and SUPERADMIN_DASHBOARD_DEFAULT_INFRA_HEALTH when fields are omitted.
 */
export function useSuperadminDashboardOverview() {
  const locale = useLocale();
  const [filters, setFilters] = useState<SuperadminDashboardFilterState>(SUPERADMIN_DASHBOARD_INITIAL_FILTERS);

  const { data: overviewEnvelope, isFetching, isError, refetch } = useQuery({
    queryKey: [...SUPERADMIN_DASHBOARD_OVERVIEW_QUERY_KEYS.all, filters.timeRange],
    queryFn: async () => {
      const res = await fetchSuperadminDashboardOverview(filters.timeRange);
      if (!res.success) {
        throw new Error(res.message || 'Failed to load dashboard telemetry');
      }
      return res;
    },
  });

  const liveData = ((overviewEnvelope as { data?: SuperadminDashboardOverviewLivePayload } | undefined)?.data ??
    overviewEnvelope ??
    {}) as SuperadminDashboardOverviewLivePayload;

  const counts = liveData.counts ?? {};
  const mrrMinor = Math.round(Number(liveData.totalMrrInr ?? 0) * 100);
  const formattedMrr = Number.isSafeInteger(mrrMinor) ? FormatCurrency(mrrMinor, 'INR', locale) : '—';

  const activeKpis = useMemo<SuperadminDashboardOverviewKpiCard[]>(
    () => [
      { title: 'Total Library Accounts', value: String(counts.totalLibraries ?? 0), icon: 'building', subtitle: 'Total created libraries', href: SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.LIBRARIES, colorTheme: 'indigo' },
      { title: 'Active Accounts', value: String(counts.activeLibraries ?? liveData.activeLibraries ?? 0), icon: 'check_circle', subtitle: 'Currently operational', href: SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.LIBRARIES, colorTheme: 'emerald' },
      { title: 'Suspended Accounts', value: String(counts.suspendedLibraries ?? 0), icon: 'power_off', subtitle: 'Blocked / compliance hold', href: SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.LIBRARIES, colorTheme: 'rose' },
      { title: 'Total Branches', value: String(counts.totalBranches ?? 0), icon: 'git_branch', subtitle: 'All libraries total branches', href: SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.BRANCHES, colorTheme: 'cyan' },
      { title: 'Active Branches', value: String(counts.activeBranches ?? 0), icon: 'store', subtitle: 'Operational branches', href: SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.BRANCHES, colorTheme: 'teal' },
      { title: 'Total Admins', value: String(counts.totalAdmins ?? 0), icon: 'shield_check', subtitle: 'Library Admin accounts', href: SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.USERS, colorTheme: 'purple' },
      { title: 'Total Managers / Staff', value: String(counts.totalStaff ?? 0), icon: 'user_check', subtitle: 'Assigned branch managers', href: SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.USERS, colorTheme: 'violet' },
      { title: 'Active Subscriptions', value: String(liveData.activeSubscriptions ?? 0), icon: 'credit_card', subtitle: 'Live tenant plans', href: SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.SUBSCRIPTIONS, colorTheme: 'blue' },
      { title: 'Monthly Recurring Revenue', value: formattedMrr, icon: 'indian_rupee', subtitle: 'Platform MRR (INR)', href: SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.BILLING, colorTheme: 'amber' },
      { title: 'Active Sessions', value: String(counts.activeUsers ?? 0), icon: 'groups', subtitle: 'Currently active sessions', href: SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.SECURITY, colorTheme: 'sky' },
      { title: 'Open Support Tickets', value: String(liveData.openSupportTickets ?? 0), icon: 'life_buoy', subtitle: 'Pending resolution', href: SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.SUPPORT_TICKETS, colorTheme: 'orange' },
      { title: 'System Health Score', value: `${liveData.systemHealthScore ?? 100}%`, icon: 'activity', subtitle: 'Database & API status', href: SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.SYSTEM_HEALTH, colorTheme: 'emerald' },
    ],
    [counts, liveData, formattedMrr],
  );

  const accountOptions = useMemo(
    () => [
      { value: 'all', label: 'All Accounts' },
      ...Array.from(new Set((liveData.recentLibraries ?? []).map((lib) => lib.name).filter(Boolean))).map((name) => ({
        value: name,
        label: name,
      })),
    ],
    [liveData.recentLibraries],
  );

  const branchOptions = useMemo(
    () => [
      { value: 'all', label: 'All Branches' },
      ...Array.from(new Set((liveData.recentBranches ?? []).map((b) => b.branchName).filter(Boolean))).map((name) => ({
        value: name,
        label: name,
      })),
    ],
    [liveData.recentBranches],
  );

  const planOptions = useMemo(
    () => [
      { value: 'all', label: 'All Plans' },
      ...Array.from(new Set((liveData.recentLibraries ?? []).map((lib) => lib.plan).filter(Boolean))).map((plan) => ({
        value: plan,
        label: plan,
      })),
    ],
    [liveData.recentLibraries],
  );

  const activeLibraries = useMemo(() => {
    const libs = liveData.recentLibraries ?? [];
    return libs.filter((lib) => {
      if (filters.account !== 'all' && lib.name.toLowerCase() !== filters.account.toLowerCase()) return false;
      if (filters.plan !== 'all' && lib.plan.toLowerCase() !== filters.plan.toLowerCase()) return false;
      if (filters.status !== 'all' && lib.status.toLowerCase() !== filters.status.toLowerCase()) return false;
      return true;
    });
  }, [liveData.recentLibraries, filters]);

  const activeBranches = useMemo(() => {
    const branches = liveData.recentBranches ?? [];
    return branches.filter((b) => {
      if (filters.account !== 'all' && b.libraryName.toLowerCase() !== filters.account.toLowerCase()) return false;
      if (filters.branch !== 'all' && b.branchName.toLowerCase() !== filters.branch.toLowerCase()) return false;
      if (filters.status !== 'all' && b.status.toLowerCase() !== filters.status.toLowerCase()) return false;
      return true;
    });
  }, [liveData.recentBranches, filters]);

  const activePendingBranches = useMemo(() => {
    const items = liveData.pendingBranches ?? [];
    if (filters.account === 'all') return items;
    return items.filter((b) => b.libraryName.toLowerCase() === filters.account.toLowerCase());
  }, [liveData.pendingBranches, filters.account]);

  const activePendingUpgrades = useMemo(() => {
    const items = liveData.pendingUpgrades ?? [];
    if (filters.account === 'all') return items;
    return items.filter((u) => u.libraryName.toLowerCase() === filters.account.toLowerCase());
  }, [liveData.pendingUpgrades, filters.account]);

  const activeAlerts = useMemo(() => {
    const items = liveData.alerts ?? [];
    if (filters.account === 'all') return items;
    return items.filter((a) => (a.entityName ?? '').toLowerCase() === filters.account.toLowerCase());
  }, [liveData.alerts, filters.account]);

  const activeTickets = useMemo(() => {
    const items = liveData.openTickets ?? [];
    if (filters.account === 'all') return items;
    return items.filter((t) => t.libraryName.toLowerCase() === filters.account.toLowerCase());
  }, [liveData.openTickets, filters.account]);

  const handleRefresh = () => {
    void refetch();
  };

  const handleResetFilters = () => {
    setFilters(SUPERADMIN_DASHBOARD_INITIAL_FILTERS);
  };

  return {
    filters,
    setFilters,
    liveData,
    infraHealth: liveData.infraHealth ?? SUPERADMIN_DASHBOARD_DEFAULT_INFRA_HEALTH,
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
    hasQueryError: isError,
    refreshing: isFetching,
    handleRefresh,
    handleResetFilters,
  };
}
