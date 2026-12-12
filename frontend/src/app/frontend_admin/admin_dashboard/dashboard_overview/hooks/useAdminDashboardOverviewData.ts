// RESPONSIBILITY: Manage live dashboard overview loading, sync state, and KPI metric computation.
// DATA FLOW: AdminDashboardOverviewMain -> useAdminDashboardOverviewData -> API -> backend controller.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { fetchAdminDashboardOverview } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/api/admin_dashboard_overview.api';
import type { AdminDashboardTimeRange } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/AdminDashboardBranchLeaderboard';
import {
  ADMIN_DASHBOARD_BRANCH_METRICS,
  getAdminDashboardTimeMultiplier,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/constants/AdminDashboardOverviewConstants';
import { formatAdminDashboardCurrency } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/utils/formatAdminDashboardCurrency';
import { useAdminBranch } from '@/app/frontend_admin/application_infrastructure/application_infrastructure_components/AdminBranchProvider';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';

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
}

export function useAdminDashboardOverviewData(
  timeRange: AdminDashboardTimeRange,
  customStartDate: string,
  customEndDate: string,
) {
  const t = useTranslations('ADMIN_DASHBOARD');
  const locale = useLocale();
  const isDemoMode = isFrontendDemoModeEnabled();
  const { selectedBranchId, branches } = useAdminBranch();
  const [isSyncing, setIsSyncing] = useState(false);
  const [remoteOverview, setRemoteOverview] = useState<AdminDashboardRemoteOverview | null>(null);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Effect contract: fetch live dashboard overview on branch change; cleanup prevents stale updates and clears timer.
  useEffect(() => {
    let active = true;
    void fetchAdminDashboardOverview<AdminDashboardRemoteOverview>(selectedBranchId)
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          if (!isDemoMode) {
            toast.error(res.message || 'Failed to load dashboard overview', { id: 'admin-dashboard-load-overview' });
          }
          return;
        }
        if (res.data && typeof res.data === 'object') {
          setRemoteOverview(res.data);
        }
      })
      .catch((err) => {
        if (active && !isDemoMode) {
          toast.error(err instanceof Error ? err.message : 'Failed to load dashboard overview', {
            id: 'admin-dashboard-load-overview',
          });
        }
      });
    return () => {
      active = false;
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, [isDemoMode, selectedBranchId]);

  const rawMetrics = useMemo(() => {
    const emptyBase = {
      branches: selectedBranchId && selectedBranchId !== 'all' ? '1' : String(branches.length || 0),
      branchesSub: selectedBranchId && selectedBranchId !== 'all' ? t('KPI_BRANCHES_TREND_SINGLE') : t('KPI_BRANCHES_TREND_ALL'),
      members: '0',
      membersSub: '0 total',
      occupancy: '0%',
      occupancySub: '0 / 0 seats',
      revenue: formatAdminDashboardCurrency(0, locale),
      revenueNum: 0,
      revenueSub: t('REALIZED_CUSTOM_UNSET_SUB'),
    };
    const base = isDemoMode ? (ADMIN_DASHBOARD_BRANCH_METRICS[selectedBranchId] ?? ADMIN_DASHBOARD_BRANCH_METRICS.all) : emptyBase;
    if (!remoteOverview) return base;
    const revMajor =
      remoteOverview.monthlyRevenueMinor !== undefined ? Math.round(Number(remoteOverview.monthlyRevenueMinor) / 100) : base.revenueNum;
    const occPct =
      remoteOverview.totalSeats && remoteOverview.totalSeats > 0
        ? `${Math.round(((remoteOverview.occupiedSeats ?? 0) / remoteOverview.totalSeats) * 100)}%`
        : base.occupancy;
    return {
      ...base,
      branches: selectedBranchId && selectedBranchId !== 'all' ? '1' : String(branches.length || 1),
      members: remoteOverview.activeMembers !== undefined ? String(remoteOverview.activeMembers) : base.members,
      membersSub: remoteOverview.totalMembers !== undefined ? `${remoteOverview.totalMembers} total` : base.membersSub,
      occupancy: occPct,
      occupancySub: remoteOverview.totalSeats !== undefined ? `${remoteOverview.occupiedSeats ?? 0} / ${remoteOverview.totalSeats} seats` : base.occupancySub,
      revenueNum: Number.isFinite(revMajor) ? revMajor : base.revenueNum,
      revenue: Number.isFinite(revMajor) ? formatAdminDashboardCurrency(revMajor, locale) : base.revenue,
    };
  }, [branches.length, isDemoMode, locale, remoteOverview, selectedBranchId, t]);

  const handleSyncOverview = () => {
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    setIsSyncing(true);
    void fetchAdminDashboardOverview<AdminDashboardRemoteOverview>(selectedBranchId)
      .then((res) => {
        if (res.success && res.data && typeof res.data === 'object') {
          setRemoteOverview(res.data);
          toast.success(t('SYNC_SUCCESS_TOAST'), { id: 'admin-dashboard-sync-overview' });
        } else {
          toast.error((!res.success ? res.message : undefined) || 'Failed to sync dashboard overview', { id: 'admin-dashboard-sync-overview' });
        }
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : 'Failed to sync dashboard overview', { id: 'admin-dashboard-sync-overview' });
      })
      .finally(() => {
        syncTimerRef.current = setTimeout(() => {
          syncTimerRef.current = null;
          setIsSyncing(false);
        }, 250);
      });
  };

  const dynamicRevenue = useMemo(() => {
    const base = rawMetrics.revenueNum;
    const multiplier = getAdminDashboardTimeMultiplier(timeRange, customStartDate, customEndDate);
    if (timeRange === 'today') return { value: formatAdminDashboardCurrency(Math.round(base * multiplier), locale), subtext: t('REALIZED_TODAY_SUB') };
    if (timeRange === 'this_week') return { value: formatAdminDashboardCurrency(Math.round(base * multiplier), locale), subtext: t('REALIZED_WEEK_SUB') };
    if (timeRange === 'custom') {
      if (customStartDate && customEndDate) {
        return {
          value: formatAdminDashboardCurrency(Math.round(base * multiplier), locale),
          subtext: t('REALIZED_CUSTOM_SUB', { start: customStartDate, end: customEndDate }),
        };
      }
      return { value: rawMetrics.revenue, subtext: t('REALIZED_CUSTOM_UNSET_SUB') };
    }
    return { value: rawMetrics.revenue, subtext: rawMetrics.revenueSub };
  }, [customEndDate, customStartDate, locale, rawMetrics, t, timeRange]);

  return { selectedBranchId, isSyncing, remoteOverview, rawMetrics, dynamicRevenue, handleSyncOverview };
}
