// hooks/useSuperadminUsageOverviewList.ts
// RESPONSIBILITY: Orchestrates TanStack Query fetching for 12-resource usage overview with debouncing.
import { useState, useEffect } from 'react';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { useQuery } from '@tanstack/react-query';
import { SUPERADMIN_USAGE_OVERVIEW_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/api/superadmin_usage_overview.query_keys';
import { fetchUsageOverviewList, fetchSystemUsageSummary } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/api/superadmin_usage_overview.api';
import type { LibraryUsageRecord } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/types/SuperadminUsageOverviewTypes';
import { useSuperadminUsageOverviewStore } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/state/useSuperadminUsageOverviewStore';

export function useSuperadminUsageOverviewList() {
  const { search, planTier, severity } = useSuperadminUsageOverviewStore();
  const [debouncedSearch, setDebouncedSearch] = useState(search);

  // Debounce API calls by 300ms (Rule 15 invariant)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const queryFilters = {
    search: debouncedSearch,
    planTier,
    severity,
  };

  const listQuery = useQuery({
    queryKey: SUPERADMIN_USAGE_OVERVIEW_QUERY_KEYS.list(queryFilters),
    queryFn: async () => {
      const res = await fetchUsageOverviewList(queryFilters);
      if (res && typeof res === 'object' && 'success' in res && !res.success) {
        throw new Error(res.message || 'Unexpected response from usage API');
      }
      const arr = extractSuperadminArray(res);
      if (arr) return arr as LibraryUsageRecord[];
      if (res && typeof res === 'object' && 'data' in res && Array.isArray(res.data)) {
        return res.data as LibraryUsageRecord[];
      }
      throw new Error('Unexpected response from usage API');
    },
    staleTime: 30000,
  });

  const summaryQuery = useQuery({
    queryKey: SUPERADMIN_USAGE_OVERVIEW_QUERY_KEYS.summary(),
    queryFn: async () => {
      const res = await fetchSystemUsageSummary();
      if (res && typeof res === 'object' && 'success' in res) {
        if (!res.success) throw new Error(res.message || 'Unexpected response from usage API');
        if (res.data) return res.data;
      } else if (res && typeof res === 'object') {
        return res as unknown as NonNullable<Awaited<ReturnType<typeof fetchSystemUsageSummary>>['data']>;
      }
      throw new Error('Unexpected response from usage API');
    },
    staleTime: 60000,
  });

  return {
    libraries: listQuery.data ?? [],
    isPending: listQuery.isPending,
    isError: listQuery.isError,
    refetch: listQuery.refetch,
    summary: summaryQuery.data,
    isSummaryPending: summaryQuery.isPending,
  };
}
