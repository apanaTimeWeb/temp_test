// RESPONSIBILITY: Fetch, scope-isolate, and map live branch leaderboard summary metrics for the admin dashboard.
// DATA FLOW: AdminDashboardBranchLeaderboard -> useAdminDashboardBranchLeaderboard -> TanStack Query -> admin_dashboard_overview.api -> backend.
import { fetchAdminDashboardBranchSummary } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/api/admin_dashboard_overview.api';
import {
  adminDashboardOverviewQueryKeys,
  buildDashboardScopeKey,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/api/admin_dashboard_overview.query_keys';
import {
  ADMIN_DASHBOARD_ALL_BRANCHES_VALUES,
  ADMIN_DASHBOARD_DEFAULT_CURRENCY,
  ADMIN_DASHBOARD_DEFAULT_TIME_RANGE,
  ADMIN_DASHBOARD_TOAST_IDS,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/constants/admin_dashboard_overview.constants';
import type {
  AdminDashboardQueryTenantScope,
  AdminDashboardTimeRange,
  BranchBenchmarkItem,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/types/admin_dashboard_overview.types';
import { convertMinorToMajor } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/utils/formatAdminDashboardCurrency';
import { resolveAdminDashboardErrorMessage } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/utils/resolveAdminDashboardErrorMessage';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { getCurrentUser } from '@/lib/auth';
import { displayValue } from '@/lib/display_value';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { toast } from '@/lib/toast';

export type { AdminDashboardTimeRange, BranchBenchmarkItem };

/** Fetches tenant/branch/user-scoped leaderboard data and maps currency-aware metrics. */
export function useAdminDashboardBranchLeaderboard(
  timeRange?: AdminDashboardTimeRange,
  customStartDate?: string,
  customEndDate?: string,
) {
  const t = useTranslations('ADMIN_DASHBOARD');
  const { selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();

  const isSpecificBranch = !isAllBranches && Boolean(selectedBranchId) && !ADMIN_DASHBOARD_ALL_BRANCHES_VALUES.has(selectedBranchId);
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

  const apiRange = timeRange ?? ADMIN_DASHBOARD_DEFAULT_TIME_RANGE;
  const queryStart = apiRange === 'custom' && customStartDate ? customStartDate : undefined;
  const queryEnd = apiRange === 'custom' && customEndDate ? customEndDate : undefined;
  const isCustomRangeInvalid =
    apiRange === 'custom' &&
    Boolean(queryStart && queryEnd && queryStart > queryEnd);

  const query = useQuery({
    queryKey: adminDashboardOverviewQueryKeys.leaderboard(scope, apiRange, { startDate: queryStart, endDate: queryEnd }),
    queryFn: () => fetchAdminDashboardBranchSummary({ branchId, range: apiRange, startDate: queryStart, endDate: queryEnd }),
    enabled: !isCustomRangeInvalid,
    // Prevent stale cross-branch/tenant rows from flashing on scope changes.
    placeholderData: (previousData) => (prevScopeKeyRef.current === scopeKey ? previousData : undefined),
  });

  useEffect(() => {
    prevScopeKeyRef.current = scopeKey;
  }, [scopeKey]);

  const currency = query.data?.currency || ADMIN_DASHBOARD_DEFAULT_CURRENCY;

  const liveBranches = useMemo<BranchBenchmarkItem[]>(() => {
    const rows = query.data?.branchSummary ?? [];
    return rows.map((row, rowIndex) => {
      const totalSeats = Number(row.totalSeats ?? 0);
      const occupiedSeats = Number(row.occupiedSeats ?? 0);
      const revMajor = Math.round(convertMinorToMajor(row.revenueMinor, currency));
      const expMajor = Math.round(convertMinorToMajor(row.expensesMinor, currency));
      const safeRev = Number.isFinite(revMajor) ? revMajor : 0;
      const safeExp = Number.isFinite(expMajor) ? expMajor : 0;
      const openComplaints = Number(row.openComplaints ?? 0);
      return {
        id: row.branchId?.trim() || row.branchName?.trim() || `branch-row-${rowIndex + 1}`,
        name: displayValue(row.branchName),
        city: displayValue(row.city),
        managerName: displayValue(row.managerName),
        totalSeats,
        occupiedSeats,
        occupancyRate: totalSeats > 0 ? Math.round((occupiedSeats / totalSeats) * 100) : 0,
        revenueMtdRupees: safeRev,
        expensesMtdRupees: safeExp,
        netProfitRupees: safeRev - safeExp,
        renewalRate: Number(row.renewalRate ?? 0),
        topBottleneck: openComplaints > 0
          ? t('OPEN_COMPLAINTS_BOTTLENECK', { count: openComplaints })
          : occupiedSeats === 0 && totalSeats > 0
            ? t('LOW_SEAT_OCCUPANCY')
            : displayValue(null),
      };
    });
  }, [currency, query.data, t]);

  const handleRetry = useCallback(async () => {
    const res = await query.refetch();
    if (res.isError) {
      toast.error(resolveAdminDashboardErrorMessage(res.error, t, 'LEADERBOARD_LOAD_ERROR'), { id: ADMIN_DASHBOARD_TOAST_IDS.SYNC_LEADERBOARD });
    }
  }, [query, t]);

  return {
    liveBranches,
    currency,
    isPending: query.isPending,
    isFetching: query.isFetching,
    isError: query.isError,
    isCustomRangeInvalid,
    errorMessage: resolveAdminDashboardErrorMessage(query.error, t, 'LEADERBOARD_LOAD_ERROR'),
    handleRetry: () => { void handleRetry(); },
  };
}
