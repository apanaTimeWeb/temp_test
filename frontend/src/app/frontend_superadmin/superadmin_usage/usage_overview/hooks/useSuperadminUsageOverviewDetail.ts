// hooks/useSuperadminUsageOverviewDetail.ts
// RESPONSIBILITY: Fetches detailed 12-resource breakdown for a single selected library.
import { useQuery } from '@tanstack/react-query';
import { SUPERADMIN_USAGE_OVERVIEW_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/api/superadmin_usage_overview.query_keys';
import { fetchLibraryUsageDetailById } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/api/superadmin_usage_overview.api';

export function useSuperadminUsageOverviewDetail(libraryId: string | null) {
  return useQuery({
    queryKey: libraryId ? SUPERADMIN_USAGE_OVERVIEW_QUERY_KEYS.detail(libraryId) : ['superadmin', 'usage', 'null'],
    queryFn: async () => {
      if (!libraryId) return null;
      const res = await fetchLibraryUsageDetailById(libraryId);
      if (res.success && res.data) return res.data;
      throw new Error((!res.success ? res.message : undefined) || 'Unexpected response from usage API');
    },
    enabled: Boolean(libraryId),
  });
}
