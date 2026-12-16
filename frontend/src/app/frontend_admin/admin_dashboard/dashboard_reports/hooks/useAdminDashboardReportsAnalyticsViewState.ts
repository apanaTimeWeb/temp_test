'use client';
// DATA FLOW: dashboard_reports route/container -> this hook or store -> owning module components; state and query updates return through explicit typed callbacks.

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchAdminDashboardReportsAnalytics } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/api/admin_dashboard_reports.api';
import { ADMIN_DASHBOARD_REPORTS_ANALYTICS_QUERY_KEYS } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/api/admin_dashboard_reports.query_keys';
import { ADMIN_DASHBOARD_REPORTS_ANALYTICS_EMPTY_DATA } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/constants/admin_dashboard_reports.constants';
import type {
  AdminDashboardReportsAnalyticsDataset,
  AdminDashboardReportsAnalyticsRange,
} from '@/app/frontend_admin/admin_dashboard/dashboard_reports/types/AdminDashboardReportsComponentTypes';
import { mapAdminDashboardReportRecordToDataset } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/utils/AdminDashboardReportsMapper';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';

function isValidReportRange(value: string | null): value is AdminDashboardReportsAnalyticsRange {
  return value === 'thisMonth' || value === 'last3Months' || value === 'thisYear';
}

export default function useAdminDashboardReportsAnalyticsViewState() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlRangeParam = searchParams?.get('range') ?? null;

  const [range, setRangeState] = useState<AdminDashboardReportsAnalyticsRange>(
    isValidReportRange(urlRangeParam) ? urlRangeParam : 'last3Months',
  );
  const [branch, setBranch] = useState('All Branches');
  const { selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();

  // Effect contract: keep local range synchronized when URL searchParams change externally (e.g. browser back/forward).
  useEffect(() => {
    if (isValidReportRange(urlRangeParam) && urlRangeParam !== range) {
      setRangeState(urlRangeParam);
    }
  }, [urlRangeParam, range]);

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
  const query = useQuery<AdminDashboardReportsAnalyticsDataset>({
    queryKey: ADMIN_DASHBOARD_REPORTS_ANALYTICS_QUERY_KEYS.list(
      { branchId: normalizedBranchId ?? 'all' },
      { range },
    ),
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
    placeholderData: keepPreviousData,
  });

  const data = query.data ?? ADMIN_DASHBOARD_REPORTS_ANALYTICS_EMPTY_DATA;
  const branchOptions = useMemo(() => data.branchSummary.map((row) => row.branch), [data.branchSummary]);

  // Effect contract: synchronize selected branch label with global AdminBranchProvider context.
  useEffect(() => {
    if (isAllBranches || !selectedBranch) {
      setBranch('All Branches');
    } else {
      const matched = branchOptions.find(
        (b) =>
          b.toLowerCase().includes(selectedBranch.name.toLowerCase()) ||
          selectedBranch.name.toLowerCase().includes(b.toLowerCase()),
      );
      setBranch(matched ?? 'All Branches');
    }
  }, [selectedBranch, isAllBranches, branchOptions]);

  const filteredBranches = useMemo(
    () => (branch === 'All Branches' ? data.branchSummary : data.branchSummary.filter((row) => row.branch === branch)),
    [branch, data.branchSummary],
  );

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
