// hooks/useSuperadminUsageOverviewList.ts
// RESPONSIBILITY: Orchestrates TanStack Query fetching for 12-resource usage overview with server pagination and debouncing.

import { useEffect, useMemo, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { SUPERADMIN_USAGE_OVERVIEW_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/api/superadmin_usage_overview.query_keys';
import { readUsageOverviewScope } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/utils/SuperadminUsageOverviewScope';
import {
  fetchSystemUsageSummary,
  fetchUsageOverviewList,
} from '@/app/frontend_superadmin/superadmin_usage/usage_overview/api/superadmin_usage_overview.api';
import { useSuperadminUsageOverviewStore } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/state/useSuperadminUsageOverviewStore';

export function useSuperadminUsageOverviewList() {
  const { search, planTier, severity, page, pageSize } = useSuperadminUsageOverviewStore();
  const [debouncedSearch, setDebouncedSearch] = useState(search);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const queryFilters = useMemo(
    () => ({
      search: debouncedSearch,
      planTier,
      severity,
      page: page + 1,
      limit: pageSize,
    }),
    [debouncedSearch, planTier, severity, page, pageSize],
  );

  const scope = useMemo(() => readUsageOverviewScope(), []);

  const listQuery = useQuery({
    queryKey: SUPERADMIN_USAGE_OVERVIEW_QUERY_KEYS.scopedList(scope, queryFilters),
    queryFn: () => fetchUsageOverviewList(queryFilters),
    placeholderData: keepPreviousData,
    staleTime: 30000,
  });

  const summaryQuery = useQuery({
    queryKey: SUPERADMIN_USAGE_OVERVIEW_QUERY_KEYS.scopedSummary(scope),
    queryFn: () => fetchSystemUsageSummary(),
    staleTime: 60000,
  });

  const libraries = listQuery.data?.items ?? [];
  const total = listQuery.data?.total ?? libraries.length;

  return {
    libraries,
    total,
    isPending: listQuery.isPending,
    isFetching: listQuery.isFetching,
    isError: listQuery.isError,
    refetch: () => {
      void listQuery.refetch();
      void summaryQuery.refetch();
    },
    summary: summaryQuery.data ?? listQuery.data?.summary,
    isSummaryPending: summaryQuery.isPending,
  };
}
