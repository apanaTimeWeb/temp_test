// RESPONSIBILITY: Derives formatted KPI display metrics and period revenue labels for dashboard_overview.
import type {
  AdminDashboardRemoteOverview,
  AdminDashboardTimeRange,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/types/admin_dashboard_overview.types';
import { formatAdminDashboardCurrencyMinor } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/utils/formatAdminDashboardCurrency';
import { displayValue } from '@/lib/display_value';

type TranslatorFn = (key: string, values?: Record<string, string | number>) => string;

export function deriveAdminDashboardOverviewMetrics(params: {
  remoteOverview: AdminDashboardRemoteOverview | null;
  activeCurrency: string;
  locale: string;
  t: TranslatorFn;
}) {
  const { remoteOverview, activeCurrency, locale, t } = params;
  const { operatingBranches, activeMembers, totalMembers, occupiedSeats, totalSeats, monthlyRevenueMinor } = remoteOverview ?? {};
  const hasSeats = occupiedSeats !== undefined && totalSeats !== undefined;
  return {
    branches: displayValue(operatingBranches),
    members: displayValue(activeMembers),
    membersSub: totalMembers === undefined ? '' : t('MEMBERS_TOTAL_SUB', { count: totalMembers }),
    occupancy: hasSeats ? `${totalSeats > 0 ? Math.round(occupiedSeats * 100 / totalSeats) : 0}%` : displayValue(null),
    occupancySub: hasSeats ? t('SEATS_OCCUPIED_SUB', { occupied: occupiedSeats, total: totalSeats }) : '',
    revenue: monthlyRevenueMinor === undefined ? displayValue(null) : formatAdminDashboardCurrencyMinor(monthlyRevenueMinor, locale, activeCurrency),
    revenueSub: monthlyRevenueMinor === undefined ? '' : t('REALIZED_MONTH_SUB'),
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
  if (!revenueSub) return { value: revenue, subtext: '' };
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
