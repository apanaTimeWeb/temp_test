// hooks/useSuperadminUsageQuotaRequestsQueries.ts
// RESPONSIBILITY: TanStack Query v5 hooks for quota upgrade requests list and KPIs with debouncing.
import { useState, useEffect } from 'react';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { useQuery } from '@tanstack/react-query';
import { SUPERADMIN_USAGE_QUOTA_REQUESTS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/api/superadmin_usage_quota_requests.query_keys';
import {
  fetchQuotaRequestsList,
  fetchQuotaRequestsKpis,
} from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/api/superadmin_usage_quota_requests.api';
import type { QuotaUpgradeRequestRecord } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/types/SuperadminUsageQuotaRequestsTypes';
import { useSuperadminUsageQuotaRequestsStore } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/state/useSuperadminUsageQuotaRequestsStore';

export function useSuperadminUsageQuotaRequestsQueries() {
  const { search, status, resourceType } = useSuperadminUsageQuotaRequestsStore();
  const [debouncedSearch, setDebouncedSearch] = useState(search);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const filters = { search: debouncedSearch, status, resourceType };

  const listQuery = useQuery({
    queryKey: SUPERADMIN_USAGE_QUOTA_REQUESTS_QUERY_KEYS.list(filters),
    queryFn: async () => {
      const res = await fetchQuotaRequestsList(filters);
      if (res && typeof res === 'object' && 'success' in res && !res.success) {
        throw new Error(res.message || 'Unexpected response from usage API');
      }
      const arr = extractSuperadminArray(res);
      if (arr) return arr as QuotaUpgradeRequestRecord[];
      if (res && typeof res === 'object' && 'data' in res && Array.isArray(res.data)) {
        return res.data as QuotaUpgradeRequestRecord[];
      }
      throw new Error('Unexpected response from usage API');
    },
    staleTime: 30000,
  });

  const kpisQuery = useQuery({
    queryKey: SUPERADMIN_USAGE_QUOTA_REQUESTS_QUERY_KEYS.kpis(),
    queryFn: async () => {
      const res = await fetchQuotaRequestsKpis();
      if (res && typeof res === 'object' && 'success' in res) {
        if (!res.success) throw new Error(res.message || 'Unexpected response from usage API');
        if (res.data) return res.data;
      } else if (res && typeof res === 'object') {
        return res as unknown as NonNullable<Awaited<ReturnType<typeof fetchQuotaRequestsKpis>>['data']>;
      }
      throw new Error('Unexpected response from usage API');
    },
    staleTime: 60000,
  });

  return {
    requests: listQuery.data ?? [],
    kpis: kpisQuery.data,
    isPending: listQuery.isPending,
    isError: listQuery.isError,
    refetch: () => {
      listQuery.refetch();
      kpisQuery.refetch();
    },
  };
}
