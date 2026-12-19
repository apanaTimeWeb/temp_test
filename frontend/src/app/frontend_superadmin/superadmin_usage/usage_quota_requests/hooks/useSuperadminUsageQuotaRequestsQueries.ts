// hooks/useSuperadminUsageQuotaRequestsQueries.ts
// RESPONSIBILITY: TanStack Query v5 hooks for paginated quota upgrade requests list and KPIs with debouncing.
import { useEffect, useMemo, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { SUPERADMIN_USAGE_QUOTA_REQUESTS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/api/superadmin_usage_quota_requests.query_keys';
import { readQuotaRequestsScope } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/utils/SuperadminUsageQuotaRequestsScope';
import {
  fetchQuotaRequestsKpis,
  fetchQuotaRequestsList,
} from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/api/superadmin_usage_quota_requests.api';
import { useSuperadminUsageQuotaRequestsStore } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/state/useSuperadminUsageQuotaRequestsStore';

export function useSuperadminUsageQuotaRequestsQueries() {
  const { search, status, resourceType, page, pageSize } = useSuperadminUsageQuotaRequestsStore();
  const [debouncedSearch, setDebouncedSearch] = useState(search);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const filters = useMemo(
    () => ({
      search: debouncedSearch,
      status,
      resourceType,
      page: page + 1,
      limit: pageSize,
    }),
    [debouncedSearch, status, resourceType, page, pageSize],
  );

  const scope = useMemo(() => readQuotaRequestsScope(), []);

  const listQuery = useQuery({
    queryKey: SUPERADMIN_USAGE_QUOTA_REQUESTS_QUERY_KEYS.scopedList(scope, filters),
    queryFn: () => fetchQuotaRequestsList(filters),
    placeholderData: keepPreviousData,
    staleTime: 30000,
  });

  const kpisQuery = useQuery({
    queryKey: SUPERADMIN_USAGE_QUOTA_REQUESTS_QUERY_KEYS.scopedKpis(scope),
    queryFn: () => fetchQuotaRequestsKpis(),
    staleTime: 60000,
  });

  const requests = listQuery.data?.items ?? [];
  const total = listQuery.data?.total ?? requests.length;

  return {
    requests,
    total,
    kpis: kpisQuery.data ?? listQuery.data?.summary,
    isPending: listQuery.isPending,
    isFetching: listQuery.isFetching,
    isError: listQuery.isError,
    refetch: () => {
      void listQuery.refetch();
      void kpisQuery.refetch();
    },
  };
}
