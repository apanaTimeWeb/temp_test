// RESPONSIBILITY: Derives formatted KPI display metrics and period revenue labels for dashboard_overview.
import type {
  AdminDashboardRemoteOverview,
  AdminDashboardTimeRange,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/types/admin_dashboard_overview.types';
import {
  convertMinorToMajor,
  formatAdminDashboardCurrency,
  formatAdminDashboardCurrencyMinor,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/utils/formatAdminDashboardCurrency';

type TranslatorFn = (key: string, values?: Record<string, string | number>) => string;

export function deriveAdminDashboardOverviewMetrics(params: {
  remoteOverview: AdminDashboardRemoteOverview | null;
  activeCurrency: string;
  branchCount: string;
  isSpecificBranch: boolean;
  locale: string;
  t: TranslatorFn;
}) {
  const { remoteOverview, activeCurrency, branchCount, isSpecificBranch, locale, t } = params;
  const emptyRev = formatAdminDashboardCurrency(0, locale, activeCurrency);
  const branchesSub = isSpecificBranch ? t('KPI_BRANCHES_TREND_SINGLE') : '';
  if (!remoteOverview) {
    return {
      branches: branchCount,
      branchesSub,
      members: '0',
      membersSub: t('MEMBERS_TOTAL_SUB', { count: 0 }),
      occupancy: '0%',
      occupancySub: t('SEATS_OCCUPIED_SUB', { occupied: 0, total: 0 }),
      revenue: emptyRev,
      revenueNum: 0,
      revenueSub: t('REALIZED_MONTH_SUB'),
    };
  }
  const revMajor =
    remoteOverview.monthlyRevenueMinor !== undefined
      ? convertMinorToMajor(remoteOverview.monthlyRevenueMinor, activeCurrency)
      : 0;
  const occPct =
    remoteOverview.totalSeats && remoteOverview.totalSeats > 0
      ? `${Math.round(((remoteOverview.occupiedSeats ?? 0) / remoteOverview.totalSeats) * 100)}%`
      : '0%';
  return {
    branches: branchCount,
    branchesSub,
    members: String(remoteOverview.activeMembers ?? 0),
    membersSub: t('MEMBERS_TOTAL_SUB', { count: remoteOverview.totalMembers ?? 0 }),
    occupancy: occPct,
    occupancySub: t('SEATS_OCCUPIED_SUB', {
      occupied: remoteOverview.occupiedSeats ?? 0,
      total: remoteOverview.totalSeats ?? 0,
    }),
    revenueNum: Number.isFinite(revMajor) ? revMajor : 0,
    revenue:
      remoteOverview.monthlyRevenueMinor !== undefined
        ? formatAdminDashboardCurrencyMinor(
            remoteOverview.monthlyRevenueMinor,
            locale,
            activeCurrency,
          )
        : emptyRev,
    revenueSub: t('REALIZED_MONTH_SUB'),
  };
}

export function deriveAdminDashboardDynamicRevenue(params: {
  timeRange: AdminDashboardTimeRange;
  customStartDate: string;
  customEndDate: string;
  revenue: string;
  revenueSub: string;
  t: TranslatorFn;
}) {
  const { timeRange, customStartDate, customEndDate, revenue, revenueSub, t } = params;
  if (timeRange === 'today') return { value: revenue, subtext: t('REALIZED_TODAY_SUB') };
  if (timeRange === 'this_week') return { value: revenue, subtext: t('REALIZED_WEEK_SUB') };
  if (timeRange === 'custom') {
    return {
      value: revenue,
      subtext:
        customStartDate && customEndDate
          ? t('REALIZED_CUSTOM_SUB', { start: customStartDate, end: customEndDate })
          : t('REALIZED_CUSTOM_UNSET_SUB'),
    };
  }
  return { value: revenue, subtext: revenueSub };
}
