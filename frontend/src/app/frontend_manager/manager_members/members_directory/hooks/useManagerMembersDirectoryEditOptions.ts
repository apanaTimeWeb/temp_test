'use client';
// DATA FLOW: Tenant scope -> TanStack Query v5 edit-options query -> members_directory.api -> backend.

import {
  fetchManagerMembersDirectoryEditOptions,
  type ManagerMembersDirectoryEditOptionsResult,
} from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.api';
import { MANAGER_MEMBERS_DIRECTORY_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.query_keys';
import type { ManagerMembersDirectoryTenantScope } from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryTypes';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

export function useManagerMembersDirectoryAllEditOptions(
  scope: ManagerMembersDirectoryTenantScope = {},
  includeMemberId?: string,
): ManagerMembersDirectoryEditOptionsResult {
  const tenantScope = useMemo(
    () => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }),
    [scope.tenantId, scope.branchId, scope.userId],
  );

  const query = useQuery({
    queryKey: MANAGER_MEMBERS_DIRECTORY_QUERY_KEYS.editOptions(tenantScope, includeMemberId),
    queryFn: async (): Promise<ManagerMembersDirectoryEditOptionsResult> => {
      const res = await fetchManagerMembersDirectoryEditOptions(includeMemberId);
      if (!res.success) {
        throw new Error(res.message || 'Unable to load edit options.');
      }
      return res.data;
    },
    staleTime: 60_000,
  });

  return query.data ?? { plans: [] };
}

export function useManagerMembersDirectoryEditOptions(scope: ManagerMembersDirectoryTenantScope = {}) {
  return useManagerMembersDirectoryAllEditOptions(scope).plans;
}
