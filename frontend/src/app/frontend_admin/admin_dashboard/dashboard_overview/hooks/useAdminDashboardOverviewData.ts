// RESPONSIBILITY: Manage live dashboard overview query, scope-gated placeholder isolation, sync action, and derived metrics.
// DATA FLOW: AdminDashboardOverviewMain -> useAdminDashboardOverviewData -> TanStack Query -> admin_dashboard_overview.api -> backend controller.
import { fetchAdminDashboardOverview } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/api/admin_dashboard_overview.api';
import {
  adminDashboardOverviewQueryKeys,
  buildDashboardScopeKey,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/api/admin_dashboard_overview.query_keys';
import {
  ADMIN_DASHBOARD_ALL_BRANCHES_VALUES,
  ADMIN_DASHBOARD_DEFAULT_CURRENCY,
  ADMIN_DASHBOARD_TOAST_IDS,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/constants/admin_dashboard_overview.constants';
import { useAdminDashboardHorizonState } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/hooks/useAdminDashboardHorizonState';
import type {
  AdminDashboardQueryTenantScope,
  AdminDashboardRemoteOverview,
  AdminDashboardSyncStatus,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/types/admin_dashboard_overview.types';
import {
  deriveAdminDashboardDynamicRevenue,
  deriveAdminDashboardOverviewMetrics,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/utils/deriveAdminDashboardOverviewMetrics';
import { resolveAdminDashboardErrorMessage } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/utils/resolveAdminDashboardErrorMessage';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { getCurrentUser } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { toast } from '@/lib/toast';

export type { AdminDashboardRemoteOverview };

/** Fetches tenant/branch/user-scoped overview KPIs and derives localized executive display metrics. */
export function useAdminDashboardOverviewData() {
  const t = useTranslations('ADMIN_DASHBOARD');
  const locale = useLocale();
  const horizon = useAdminDashboardHorizonState();
  const { selectedBranchId, selectedBranch, isAllBranches, branches } = useAdminBranch();

  const isSpecificBranch =
    !isAllBranches &&
    Boolean(selectedBranchId) &&
    !ADMIN_DASHBOARD_ALL_BRANCHES_VALUES.has(selectedBranchId);
  const branchId = isSpecificBranch ? selectedBranchId : undefined;
  const sessionUser = getCurrentUser('admin');
  const libraryId =
    (selectedBranch as { libraryId?: string } | null)?.libraryId ??
    (typeof sessionUser?.libraryId === 'string' ? sessionUser.libraryId : null);
  const userId = typeof sessionUser?.userId === 'string' ? sessionUser.userId : 'anon';
  const role = typeof sessionUser?.role === 'string' ? sessionUser.role : 'admin';

  const scope = useMemo<AdminDashboardQueryTenantScope>(
    () => ({ libraryId, branchId: branchId ?? null, userId, role }),
    [branchId, libraryId, role, userId],
  );
  const scopeKey = buildDashboardScopeKey(scope);
  const prevScopeKeyRef = useRef<string>(scopeKey);

  const queryStart = horizon.timeRange === 'custom' && horizon.customStartDate ? horizon.customStartDate : undefined;
  const queryEnd = horizon.timeRange === 'custom' && horizon.customEndDate ? horizon.customEndDate : undefined;

  const query = useQuery({
    queryKey: adminDashboardOverviewQueryKeys.summary(scope, { range: horizon.timeRange, startDate: queryStart, endDate: queryEnd }),
    queryFn: () => fetchAdminDashboardOverview({ branchId, range: horizon.timeRange, startDate: queryStart, endDate: queryEnd }),
    enabled: !horizon.isCustomRangeInvalid,
    // Keep previous data only while remaining inside the exact same tenant/branch/user scope.
    placeholderData: (previousData) => (prevScopeKeyRef.current === scopeKey ? previousData : undefined),
  });

  useEffect(() => {
    prevScopeKeyRef.current = scopeKey;
  }, [scopeKey]);

  const remoteOverview: AdminDashboardRemoteOverview | null = query.data ?? null;
  const activeCurrency = remoteOverview?.currency || ADMIN_DASHBOARD_DEFAULT_CURRENCY;

  const rawMetrics = useMemo(
    () =>
      deriveAdminDashboardOverviewMetrics({
        remoteOverview,
        activeCurrency,
        branchCount: isSpecificBranch ? '1' : String(branches.length),
        isSpecificBranch,
        locale,
        t,
      }),
    [activeCurrency, branches.length, isSpecificBranch, locale, remoteOverview, t],
  );

  const dynamicRevenue = useMemo(
    () =>
      deriveAdminDashboardDynamicRevenue({
        timeRange: horizon.timeRange,
        customStartDate: horizon.customStartDate,
        customEndDate: horizon.customEndDate,
        revenue: rawMetrics.revenue,
        revenueSub: rawMetrics.revenueSub,
        t,
      }),
    [horizon.customEndDate, horizon.customStartDate, horizon.timeRange, rawMetrics, t],
  );

  const handleSyncOverview = useCallback(async () => {
    const res = await query.refetch();
    if (res.isError) {
      toast.error(resolveAdminDashboardErrorMessage(res.error, t, 'SYNC_FAILED_TOAST'), { id: ADMIN_DASHBOARD_TOAST_IDS.SYNC_OVERVIEW });
      return;
    }
    toast.success(t('SYNC_SUCCESS_TOAST'), { id: ADMIN_DASHBOARD_TOAST_IDS.SYNC_OVERVIEW });
  }, [query, t]);

  const syncStatus: AdminDashboardSyncStatus = query.isPending ? 'loading' : query.isError ? 'error' : query.isFetching ? 'syncing' : 'synced';

  return {
    selectedBranchId,
    ...horizon,
    isLoading: query.isPending,
    isSyncing: query.isFetching,
    syncStatus,
    isError: query.isError,
    errorMessage: resolveAdminDashboardErrorMessage(query.error, t, 'LOAD_FAILED'),
    remoteOverview,
    rawMetrics,
    dynamicRevenue,
    handleSyncOverview: () => { void handleSyncOverview(); },
  };
}
