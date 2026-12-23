// RESPONSIBILITY: Fetch active SaaS plan options with live Admin/Manager module previews for Create Library wizard.
// FLOW: SuperadminLibrariesCreateStepPlanPicker -> useSuperadminLibrariesOverviewPlanOptions -> fetchLibraryPlanOptions
'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getCurrentUser } from '@/lib/auth';
import { fetchLibraryPlanOptions } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/api/superadmin_libraries_overview.api';
import {
  SUPERADMIN_LIBRARIES_OVERVIEW_QUERY_KEYS,
  type LibrariesOverviewQueryScope,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/api/superadmin_libraries_overview.query_keys';
import { extractLibrariesOverviewArray } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/utils/SuperadminLibrariesOverviewEnvelope';
import type { LibraryPlanOption } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesCreateAccountTypes';

function readScope(): LibrariesOverviewQueryScope {
  const user = getCurrentUser('superadmin');
  return {
    userId: typeof user?.userId === 'string' ? user.userId : typeof user?.id === 'string' ? user.id : undefined,
    tenantId: typeof user?.tenantId === 'string' ? user.tenantId : undefined,
    branchId: typeof user?.branchId === 'string' ? user.branchId : null,
  };
}

export function useSuperadminLibrariesOverviewPlanOptions(enabled: boolean) {
  const scope = useMemo(() => readScope(), []);
  const query = useQuery({
    queryKey: SUPERADMIN_LIBRARIES_OVERVIEW_QUERY_KEYS.scopedPlanOptions(scope),
    enabled,
    staleTime: 30_000,
    queryFn: async (): Promise<LibraryPlanOption[]> => {
      const res = await fetchLibraryPlanOptions();
      if (!res.success) {
        throw new Error('Failed to load plan options');
      }
      return extractLibrariesOverviewArray(res) as LibraryPlanOption[];
    },
  });

  return {
    plans: query.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    refetch: query.refetch,
  };
}
