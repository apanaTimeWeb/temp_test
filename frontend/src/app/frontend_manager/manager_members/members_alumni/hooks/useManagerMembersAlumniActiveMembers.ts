'use client';

import { fetchManagerAlumniActiveMembers } from '@/app/frontend_manager/manager_members/members_alumni/api/manager_members_alumni.api';
import { MANAGER_MEMBERS_ALUMNI_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_alumni/api/manager_members_alumni.query_keys';
import type { AlumniStudentOption } from '@/app/frontend_manager/manager_members/members_alumni/types/ManagerMembersAlumniComponentTypes';
import type { ManagerMembersAlumniTenantScope } from '@/app/frontend_manager/manager_members/members_alumni/types/ManagerMembersAlumniTypes';
import { logger } from '@/lib/logger';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { toast } from 'sonner';

function parseArrayPayload(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)) {
    return (data as { items: unknown[] }).items;
  }
  return [];
}

/** Manages active student options for the Add Alumni modal via TanStack Query v5. */
export function useManagerMembersAlumniActiveMembers(isOpen: boolean, scope: ManagerMembersAlumniTenantScope = {}) {
  const tErrors = useTranslations('manager.manager_alumni.errors');
  const tenantScope = useMemo(
    () => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }),
    [scope.tenantId, scope.branchId, scope.userId],
  );

  const membersQuery = useQuery({
    queryKey: MANAGER_MEMBERS_ALUMNI_QUERY_KEYS.activeMembers(tenantScope),
    enabled: isOpen,
    staleTime: 30_000,
    queryFn: async (): Promise<AlumniStudentOption[]> => {
      const safeMsg = tErrors('LOAD_FAILED');
      let res: Awaited<ReturnType<typeof fetchManagerAlumniActiveMembers>>;
      try {
        res = await fetchManagerAlumniActiveMembers();
      } catch (err) {
        logger.warn('Alumni active members query threw an error', { isErrorInstance: err instanceof Error });
        toast.error(safeMsg, { id: 'alumni-members-load-error' });
        throw new Error(safeMsg);
      }
      if (!res.success || !res.data) {
        logger.warn('Failed to fetch alumni active members', { errorCode: res.success ? 'EMPTY_DATA' : res.errorCode });
        toast.error(safeMsg, { id: 'alumni-members-load-error' });
        throw new Error(safeMsg);
      }
      return parseArrayPayload(res.data).map((raw) => {
        const r = raw as Record<string, unknown>;
        return {
          id: String(r.memberCode ?? r.id ?? ''),
          memberUuid: typeof r.id === 'string' ? r.id : undefined,
          name: String(r.name ?? 'Member'),
          phone: String(r.phone ?? ''),
          seat: typeof r.seat === 'string' ? r.seat : undefined,
          securityDeposit: typeof r.securityDeposit === 'number' && r.securityDeposit > 0 ? r.securityDeposit : undefined,
          department: typeof r.department === 'string' ? r.department : undefined,
          status: String(r.status ?? 'Active'),
        };
      });
    },
  });

  return membersQuery.data ?? [];
}
