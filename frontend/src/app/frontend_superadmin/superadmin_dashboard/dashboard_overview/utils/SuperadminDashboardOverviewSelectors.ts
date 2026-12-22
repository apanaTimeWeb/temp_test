// RESPONSIBILITY: Pure KPI card, filter option, and collection selectors for dashboard_overview.
import { SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/config/superadmin_dashboard_overview.url_config';
import { FormatCurrency } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/utils/SuperadminDashboardOverviewFormatters';
import type {
  SuperadminDashboardFilterState,
  SuperadminDashboardOverviewKpiCard,
  SuperadminDashboardOverviewLivePayload,
} from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/types/SuperadminDashboardOverviewTypes';

export function buildDashboardOverviewKpis(
  liveData: SuperadminDashboardOverviewLivePayload,
  locale: string,
): SuperadminDashboardOverviewKpiCard[] {
  const counts = liveData.counts ?? {};
  const mrrMinor = Math.round(Number(liveData.totalMrrInr ?? 0) * 100);
  const formattedMrr = Number.isSafeInteger(mrrMinor) ? FormatCurrency(mrrMinor, 'INR', locale) : '—';
  const healthValue =
    typeof liveData.systemHealthScore === 'number' && Number.isFinite(liveData.systemHealthScore)
      ? `${liveData.systemHealthScore}%`
      : '—';
  const routes = SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS;
  return [
    { title: 'Total Library Accounts', value: String(counts.totalLibraries ?? 0), icon: 'building', subtitle: 'Total created libraries', href: routes.LIBRARIES, colorTheme: 'indigo' },
    { title: 'Active Accounts', value: String(counts.activeLibraries ?? liveData.activeLibraries ?? 0), icon: 'check_circle', subtitle: 'Currently operational', href: routes.LIBRARIES, colorTheme: 'emerald' },
    { title: 'Suspended Accounts', value: String(counts.suspendedLibraries ?? 0), icon: 'power_off', subtitle: 'Blocked / compliance hold', href: routes.LIBRARIES, colorTheme: 'rose' },
    { title: 'Total Branches', value: String(counts.totalBranches ?? 0), icon: 'git_branch', subtitle: 'All libraries total branches', href: routes.BRANCHES, colorTheme: 'cyan' },
    { title: 'Active Branches', value: String(counts.activeBranches ?? 0), icon: 'store', subtitle: 'Operational branches', href: routes.BRANCHES, colorTheme: 'teal' },
    { title: 'Total Admins', value: String(counts.totalAdmins ?? 0), icon: 'shield_check', subtitle: 'Library Admin accounts', href: routes.USERS, colorTheme: 'purple' },
    { title: 'Total Managers / Staff', value: String(counts.totalStaff ?? 0), icon: 'user_check', subtitle: 'Assigned branch managers', href: routes.USERS, colorTheme: 'violet' },
    { title: 'Active Subscriptions', value: String(liveData.activeSubscriptions ?? 0), icon: 'credit_card', subtitle: 'Live tenant plans', href: routes.SUBSCRIPTIONS, colorTheme: 'blue' },
    { title: 'Monthly Recurring Revenue', value: formattedMrr, icon: 'indian_rupee', subtitle: 'Platform MRR (INR)', href: routes.BILLING, colorTheme: 'amber' },
    { title: 'Active Sessions', value: String(counts.activeUsers ?? 0), icon: 'groups', subtitle: 'Currently active sessions', href: routes.SECURITY, colorTheme: 'sky' },
    { title: 'Open Support Tickets', value: String(liveData.openSupportTickets ?? 0), icon: 'life_buoy', subtitle: 'Pending resolution', href: routes.SUPPORT_TICKETS, colorTheme: 'orange' },
    { title: 'System Health Score', value: healthValue, icon: 'activity', subtitle: 'Database & API status', href: routes.SYSTEM_HEALTH, colorTheme: 'emerald' },
  ];
}

export function buildDashboardFilterOptions(liveData: SuperadminDashboardOverviewLivePayload) {
  const unique = (vals: (string | undefined)[]) =>
    Array.from(new Set(vals.filter((v): v is string => Boolean(v && v.trim()))));
  return {
    accountOptions: [{ value: 'all', label: 'All Accounts' }, ...unique((liveData.recentLibraries ?? []).map((l) => l.name)).map((v) => ({ value: v, label: v }))],
    branchOptions: [{ value: 'all', label: 'All Branches' }, ...unique((liveData.recentBranches ?? []).map((b) => b.branchName)).map((v) => ({ value: v, label: v }))],
    planOptions: [{ value: 'all', label: 'All Plans' }, ...unique((liveData.recentLibraries ?? []).map((l) => l.plan)).map((v) => ({ value: v, label: v }))],
  };
}

export function filterDashboardOverviewData(
  liveData: SuperadminDashboardOverviewLivePayload,
  filters: SuperadminDashboardFilterState,
) {
  const eq = (a: string | undefined, b: string) => (a ?? '').toLowerCase() === b.toLowerCase();
  const byAccount = filters.account !== 'all';
  return {
    activeLibraries: (liveData.recentLibraries ?? []).filter(
      (lib) => (!byAccount || eq(lib.name, filters.account)) && (filters.plan === 'all' || eq(lib.plan, filters.plan)) && (filters.status === 'all' || eq(lib.status, filters.status)),
    ),
    activeBranches: (liveData.recentBranches ?? []).filter(
      (b) => (!byAccount || eq(b.libraryName, filters.account)) && (filters.branch === 'all' || eq(b.branchName, filters.branch)) && (filters.status === 'all' || eq(b.status, filters.status)),
    ),
    activePendingBranches: byAccount ? (liveData.pendingBranches ?? []).filter((b) => eq(b.libraryName, filters.account)) : (liveData.pendingBranches ?? []),
    activePendingUpgrades: byAccount ? (liveData.pendingUpgrades ?? []).filter((u) => eq(u.libraryName, filters.account)) : (liveData.pendingUpgrades ?? []),
    activeAlerts: byAccount ? (liveData.alerts ?? []).filter((a) => eq(a.entityName, filters.account)) : (liveData.alerts ?? []),
    activeTickets: byAccount ? (liveData.openTickets ?? []).filter((t) => eq(t.libraryName, filters.account)) : (liveData.openTickets ?? []),
  };
}
