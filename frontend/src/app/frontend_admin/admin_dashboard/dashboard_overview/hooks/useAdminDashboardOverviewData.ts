// RESPONSIBILITY: Manage live dashboard overview loading, sync state, and KPI metric computation.
// DATA FLOW: AdminDashboardOverviewMain -> useAdminDashboardOverviewData -> TanStack Query -> API -> backend controller.
import { fetchAdminDashboardOverview } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/api/admin_dashboard_overview.api';
import { adminDashboardOverviewQueryKeys } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/api/admin_dashboard_overview.query_keys';
import type { AdminDashboardTimeRange } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/AdminDashboardBranchLeaderboard';
import { formatAdminDashboardCurrency, formatAdminDashboardCurrencyMinor } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/utils/formatAdminDashboardCurrency';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { ApiResponseError } from '@/lib/apiSchema';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { toast } from 'sonner';

export interface AdminDashboardRemoteOverview {
  activeMembers?: number;
  totalMembers?: number;
  expiringMembers?: number;
  occupiedSeats?: number;
  totalSeats?: number;
  totalLockers?: number;
  occupiedLockers?: number;
  monthlyRevenueMinor?: string;
  monthlyExpenseMinor?: string;
  pendingDuesMinor?: string;
  openComplaints?: number;
  openEnquiries?: number;
  unreadNotifications?: number;
  currency?: string;
}

export function useAdminDashboardOverviewData(
  timeRange: AdminDashboardTimeRange,
  customStartDate: string,
  customEndDate: string,
) {
  const t = useTranslations('ADMIN_DASHBOARD');
  const locale = useLocale();
  const { selectedBranchId, selectedBranch, isAllBranches, branches } = useAdminBranch();
  const branchId = !isAllBranches && selectedBranchId && selectedBranchId !== 'all' && selectedBranchId !== 'ALL' ? selectedBranchId : undefined;
  const libraryId = (selectedBranch as { libraryId?: string } | null)?.libraryId ?? null;
  const scope = useMemo(() => ({ libraryId, branchId: branchId ?? null }), [libraryId, branchId]);
  const hasValidCustomRange = timeRange !== 'custom' || !customStartDate || !customEndDate || customStartDate <= customEndDate;
  const queryStart = timeRange === 'custom' && customStartDate ? customStartDate : undefined;
  const queryEnd = timeRange === 'custom' && customEndDate ? customEndDate : undefined;

  const query = useQuery({
    queryKey: adminDashboardOverviewQueryKeys.summary(scope, { range: timeRange, startDate: queryStart, endDate: queryEnd }),
    queryFn: () => fetchAdminDashboardOverview({ branchId, range: timeRange, startDate: queryStart, endDate: queryEnd }),
    enabled: hasValidCustomRange,
    placeholderData: keepPreviousData,
  });

  const remoteOverview = query.data ?? null;
  const activeCurrency = remoteOverview?.currency || 'INR';

  const rawMetrics = useMemo(() => {
    const emptyBase = {
      branches: selectedBranchId && selectedBranchId !== 'all' ? '1' : String(branches.length || 0),
      branchesSub: selectedBranchId && selectedBranchId !== 'all' ? t('KPI_BRANCHES_TREND_SINGLE') : '',
      members: '0',
      membersSub: t('MEMBERS_TOTAL_SUB', { count: 0 }),
      occupancy: '0%',
      occupancySub: t('SEATS_OCCUPIED_SUB', { occupied: 0, total: 0 }),
      revenue: formatAdminDashboardCurrency(0, locale, activeCurrency),
      revenueNum: 0,
      revenueSub: t('REALIZED_MONTH_SUB'),
    };
    if (!remoteOverview) return emptyBase;
    const revMajor =
      remoteOverview.monthlyRevenueMinor !== undefined ? Number(remoteOverview.monthlyRevenueMinor) / 100 : emptyBase.revenueNum;
    const occPct =
      remoteOverview.totalSeats && remoteOverview.totalSeats > 0
        ? `${Math.round(((remoteOverview.occupiedSeats ?? 0) / remoteOverview.totalSeats) * 100)}%`
        : emptyBase.occupancy;
    return {
      ...emptyBase,
      branches: selectedBranchId && selectedBranchId !== 'all' ? '1' : String(branches.length || 1),
      members: remoteOverview.activeMembers !== undefined ? String(remoteOverview.activeMembers) : emptyBase.members,
      membersSub: remoteOverview.totalMembers !== undefined ? t('MEMBERS_TOTAL_SUB', { count: remoteOverview.totalMembers }) : emptyBase.membersSub,
      occupancy: occPct,
      occupancySub: remoteOverview.totalSeats !== undefined ? t('SEATS_OCCUPIED_SUB', { occupied: remoteOverview.occupiedSeats ?? 0, total: remoteOverview.totalSeats }) : emptyBase.occupancySub,
      revenueNum: Number.isFinite(revMajor) ? revMajor : emptyBase.revenueNum,
      revenue: remoteOverview.monthlyRevenueMinor !== undefined
        ? formatAdminDashboardCurrencyMinor(remoteOverview.monthlyRevenueMinor, locale, activeCurrency)
        : emptyBase.revenue,
    };
  }, [activeCurrency, branches.length, locale, remoteOverview, selectedBranchId, t]);

  const handleSyncOverview = async () => {
    const res = await query.refetch();
    if (res.isError) {
      toast.error(res.error instanceof ApiResponseError ? res.error.message : t('SYNC_FAILED_TOAST'), {
        id: 'admin-dashboard-sync-overview',
      });
      return;
    }
    toast.success(t('SYNC_SUCCESS_TOAST'), { id: 'admin-dashboard-sync-overview' });
  };

  const dynamicRevenue = useMemo(() => {
    if (timeRange === 'today') return { value: rawMetrics.revenue, subtext: t('REALIZED_TODAY_SUB') };
    if (timeRange === 'this_week') return { value: rawMetrics.revenue, subtext: t('REALIZED_WEEK_SUB') };
    if (timeRange === 'custom') {
      if (customStartDate && customEndDate) {
        return {
          value: rawMetrics.revenue,
          subtext: t('REALIZED_CUSTOM_SUB', { start: customStartDate, end: customEndDate }),
        };
      }
      return { value: rawMetrics.revenue, subtext: t('REALIZED_CUSTOM_UNSET_SUB') };
    }
    return { value: rawMetrics.revenue, subtext: rawMetrics.revenueSub };
  }, [customEndDate, customStartDate, rawMetrics, t, timeRange]);

  return {
    selectedBranchId,
    isSyncing: query.isFetching,
    isError: query.isError,
    errorMessage: query.error instanceof ApiResponseError ? query.error.message : t('LOAD_FAILED'),
    remoteOverview,
    rawMetrics,
    dynamicRevenue,
    handleSyncOverview: () => { void handleSyncOverview(); },
  };
}
