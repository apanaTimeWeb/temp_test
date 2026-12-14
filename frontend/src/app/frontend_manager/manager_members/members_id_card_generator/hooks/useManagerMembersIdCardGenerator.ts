'use client';

import { fetchManagerIdCardGenerator } from '@/app/frontend_manager/manager_members/members_id_card_generator/api/manager_members_id_card_generator.api';
import { MANAGER_STUDENTS_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_id_card_generator/api/manager_members_id_card_generator.query_keys';
import type { ManagerMembersIdCardGeneratorTenantScope } from '@/app/frontend_manager/manager_members/members_id_card_generator/types/ManagerMembersIdCardGeneratorTypes';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

/** DATA FLOW: Tenant scope -> TanStack Query v5 directory query -> ID card generator student list. */

export function useManagerIdCardGenerator(scope: ManagerMembersIdCardGeneratorTenantScope = {}) {
  const tenantScope = useMemo(
    () => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }),
    [scope.tenantId, scope.branchId, scope.userId],
  );
  return useQuery({
    queryKey: MANAGER_STUDENTS_QUERY_KEYS.list(tenantScope),
    queryFn: fetchManagerIdCardGenerator,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}
