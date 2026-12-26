'use client';
// RESPONSIBILITY: Manage URL-synced range state, tenant/branch/user-scoped reports query, and filtered branch view state.
// DATA FLOW: AdminDashboardReportsAnalyticsPanel -> useAdminDashboardReportsAnalyticsViewState -> TanStack Query -> admin_dashboard_reports.api -> backend controller.
import { fetchAdminDashboardReportsAnalytics } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/api/admin_dashboard_reports.api';
import {
  ADMIN_DASHBOARD_REPORTS_ANALYTICS_QUERY_KEYS,
  buildReportsScopeKey,
  type AdminDashboardReportsQueryTenantScope,
} from '@/app/frontend_admin/admin_dashboard/dashboard_reports/api/admin_dashboard_reports.query_keys';
import {
  ADMIN_DASHBOARD_REPORTS_ALL_BRANCHES_LABEL,
  ADMIN_DASHBOARD_REPORTS_ANALYTICS_EMPTY_DATA,
  ADMIN_DASHBOARD_REPORTS_DEFAULT_RANGE,
} from '@/app/frontend_admin/admin_dashboard/dashboard_reports/constants/admin_dashboard_reports.constants';
import type {
  AdminDashboardReportsAnalyticsDataset,
  AdminDashboardReportsAnalyticsRange,
} from '@/app/frontend_admin/admin_dashboard/dashboard_reports/types/AdminDashboardReportsComponentTypes';
import { mapAdminDashboardReportRecordToDataset } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/utils/AdminDashboardReportsMapper';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { getCurrentUser } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

function isValidReportRange(value: string | null): value is AdminDashboardReportsAnalyticsRange {
  return value === 'thisMonth' || value === 'last3Months' || value === 'thisYear';
}

/** Coordinates URL-synced date range, scope-gated reports query, and branch filter synchronization. */
export default function useAdminDashboardReportsAnalyticsViewState() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlRangeParam = searchParams?.get('range') ?? null;

  const [range, setRangeState] = useState<AdminDashboardReportsAnalyticsRange>(
    isValidReportRange(urlRangeParam) ? urlRangeParam : ADMIN_DASHBOARD_REPORTS_DEFAULT_RANGE,
  );
  const [branch, setBranch] = useState(ADMIN_DASHBOARD_REPORTS_ALL_BRANCHES_LABEL);
  const { selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();

  // Keep local range synchronized only when URL searchParams actually change externally (e.g. browser back/forward).
  const prevUrlRangeRef = useRef<string | null>(urlRangeParam);
  useEffect(() => {
    if (prevUrlRangeRef.current !== urlRangeParam) {
      prevUrlRangeRef.current = urlRangeParam;
      if (isValidReportRange(urlRangeParam)) setRangeState(urlRangeParam);
    }
  }, [urlRangeParam]);

  const setRange = useCallback(
    (nextRange: AdminDashboardReportsAnalyticsRange) => {
      setRangeState(nextRange);
      if (!pathname || !router?.replace) return;
      const nextParams = new URLSearchParams(searchParams?.toString() ?? '');
      nextParams.set('range', nextRange);
      router.replace(`${pathname}?${nextParams.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const normalizedBranchId =
    !isAllBranches && selectedBranchId && selectedBranchId.toUpperCase() !== 'ALL'
      ? selectedBranchId
      : undefined;
  const sessionUser = getCurrentUser('admin');
  const libraryId =
    (selectedBranch as { libraryId?: string } | null)?.libraryId ??
    (typeof sessionUser?.libraryId === 'string' ? sessionUser.libraryId : null);
  const userId = typeof sessionUser?.userId === 'string' ? sessionUser.userId : 'anon';
  const role = typeof sessionUser?.role === 'string' ? sessionUser.role : 'admin';

  const scope = useMemo<AdminDashboardReportsQueryTenantScope>(
    () => ({ libraryId, branchId: normalizedBranchId ?? 'all', userId, role }),
    [libraryId, normalizedBranchId, role, userId],
  );
  const scopeKey = buildReportsScopeKey(scope);
  const prevScopeKeyRef = useRef<string>(scopeKey);

  const query = useQuery<AdminDashboardReportsAnalyticsDataset>({
    queryKey: ADMIN_DASHBOARD_REPORTS_ANALYTICS_QUERY_KEYS.list(scope, { range }),
    queryFn: async () => {
      const records = await fetchAdminDashboardReportsAnalytics({
        range,
        branchId: normalizedBranchId,
      });
      const first = Array.isArray(records) && records.length > 0 ? records[0] : undefined;
      if (first && typeof first === 'object') {
        return mapAdminDashboardReportRecordToDataset(first as Record<string, unknown>, range);
      }
      return ADMIN_DASHBOARD_REPORTS_ANALYTICS_EMPTY_DATA;
    },
    // Prevent stale cross-branch/tenant/user charts from flashing on scope changes.
    placeholderData: (previousData) =>
      prevScopeKeyRef.current === scopeKey ? previousData : undefined,
  });

  useEffect(() => {
    prevScopeKeyRef.current = scopeKey;
  }, [scopeKey]);

  const data = query.data ?? ADMIN_DASHBOARD_REPORTS_ANALYTICS_EMPTY_DATA;
  const branchOptions = useMemo(() => Array.from(new Set(data.branchSummary.map((row) => row.branch))), [data.branchSummary]);

  // Synchronize selected branch label using exact branchId first, then exact name (no substring match).
  useEffect(() => {
    if (isAllBranches || !selectedBranch) { setBranch(ADMIN_DASHBOARD_REPORTS_ALL_BRANCHES_LABEL); return; }
    const targetId = selectedBranchId?.trim().toLowerCase() ?? '';
    const targetName = selectedBranch.name.trim().toLowerCase();
    const matched =
      (targetId && targetId !== 'all' ? data.branchSummary.find((row) => row.branchId?.trim().toLowerCase() === targetId) : undefined) ??
      (targetName ? data.branchSummary.find((row) => row.branch.trim().toLowerCase() === targetName) : undefined);
    setBranch(matched?.branch ?? ADMIN_DASHBOARD_REPORTS_ALL_BRANCHES_LABEL);
  }, [selectedBranch, selectedBranchId, isAllBranches, data.branchSummary]);

  const filteredBranches = useMemo(() => {
    if (branch === ADMIN_DASHBOARD_REPORTS_ALL_BRANCHES_LABEL) return data.branchSummary;
    if (!isAllBranches && selectedBranchId && selectedBranchId.toUpperCase() !== 'ALL') {
      const targetId = selectedBranchId.trim().toLowerCase();
      const byId = data.branchSummary.filter((row) => row.branchId?.trim().toLowerCase() === targetId);
      if (byId.length > 0 && byId.some((row) => row.branch === branch)) return byId;
    }
    return data.branchSummary.filter((row) => row.branch === branch);
  }, [branch, data.branchSummary, isAllBranches, selectedBranchId]);

  return {
    range,
    setRange,
    branch,
    setBranch,
    data,
    branchOptions,
    filteredBranches,
    isLoading: query.isPending,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  } as const;
}
