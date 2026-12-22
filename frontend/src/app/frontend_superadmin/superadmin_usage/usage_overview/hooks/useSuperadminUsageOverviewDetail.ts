// hooks/useSuperadminUsageOverviewDetail.ts
// RESPONSIBILITY: Fetches detailed 12-resource breakdown for a single selected library (session-scoped key).
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { SUPERADMIN_USAGE_OVERVIEW_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/api/superadmin_usage_overview.query_keys';
import { fetchLibraryUsageDetailById } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/api/superadmin_usage_overview.api';
import { readUsageOverviewScope } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/utils/SuperadminUsageOverviewScope';

export function useSuperadminUsageOverviewDetail(libraryId: string | null) {
  const scope = useMemo(() => readUsageOverviewScope(), []);
  return useQuery({
    queryKey: SUPERADMIN_USAGE_OVERVIEW_QUERY_KEYS.scopedDetail(scope, libraryId ?? 'none'),
    queryFn: async () => {
      if (!libraryId) return null;
      return fetchLibraryUsageDetailById(libraryId);
    },
    enabled: Boolean(libraryId),
  });
}
