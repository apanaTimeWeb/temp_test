// hooks/useSuperadminUsageQuotaRequestsQueries.ts
// RESPONSIBILITY: TanStack Query v5 hooks for quota upgrade requests list and KPIs with debouncing.
import { useState, useEffect } from 'react';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { useQuery } from '@tanstack/react-query';
import { SUPERADMIN_USAGE_QUOTA_REQUESTS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/api/superadmin_usage_quota_requests.query_keys';
import {
  fetchQuotaRequestsList,
  fetchQuotaRequestsKpis,
} from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/api/superadmin_usage_quota_requests.api';
import type { QuotaUpgradeRequestRecord } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/types/SuperadminUsageQuotaRequestsTypes';
import { useSuperadminUsageQuotaRequestsStore } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/state/useSuperadminUsageQuotaRequestsStore';
import {
  getMockQuotaRequestsResponse,
  getMockQuotaRequestsKpisResponse,
} from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/mocks/handlers/superadmin_usage_quota_requests.handlers';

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
      try {
        const res = await fetchQuotaRequestsList(filters);
        if (res.success && res.data) return (extractSuperadminArray(res) ?? res.data) as QuotaUpgradeRequestRecord[];
        if (isFrontendDemoModeEnabled()) {
          return getMockQuotaRequestsResponse(debouncedSearch, status, resourceType).data ?? [];
        }
        throw new Error((!res.success ? res.message : undefined) || 'Unexpected response from usage API');
      } catch (err) {
        if (isFrontendDemoModeEnabled()) {
          return getMockQuotaRequestsResponse(debouncedSearch, status, resourceType).data ?? [];
        }
        throw err;
      }
    },
    staleTime: 30000,
  });

  const kpisQuery = useQuery({
    queryKey: SUPERADMIN_USAGE_QUOTA_REQUESTS_QUERY_KEYS.kpis(),
    queryFn: async () => {
      try {
        const res = await fetchQuotaRequestsKpis();
        if (res.success && res.data) return res.data;
        if (isFrontendDemoModeEnabled()) {
          return getMockQuotaRequestsKpisResponse().data!;
        }
        throw new Error((!res.success ? res.message : undefined) || 'Unexpected response from usage API');
      } catch (err) {
        if (isFrontendDemoModeEnabled()) {
          return getMockQuotaRequestsKpisResponse().data!;
        }
        throw err;
      }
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
