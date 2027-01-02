'use client';

import { fetchManagerAlumniActiveMembers } from '@/app/frontend_manager/manager_members/members_alumni/api/manager_members_alumni.api';
import { MANAGER_MEMBERS_ALUMNI_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_alumni/api/manager_members_alumni.query_keys';
import type { AlumniStudentOption } from '@/app/frontend_manager/manager_members/members_alumni/types/ManagerMembersAlumniComponentTypes';
import type { ManagerMembersAlumniTenantScope } from '@/app/frontend_manager/manager_members/members_alumni/types/ManagerMembersAlumniTypes';
import {
  AlumniRequestError,
  extractAlumniErrorMeta,
  isAlumniActionable4xx,
  resolveAlumniErrorKey,
} from '@/app/frontend_manager/manager_members/members_alumni/utils/ManagerMembersAlumniFormatting';
import { logger } from '@/lib/logger';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { toast } from '@/lib/toast';

const EMPTY_MEMBERS: AlumniStudentOption[] = [];
const DEFAULT_ACTIVE_MEMBERS_LIMIT = 25;

function parseArrayPayload(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)) {
    return (data as { items: unknown[] }).items;
  }
  return [];
}

/** Manages active student options for the Add Alumni modal via TanStack Query v5 with server search/pagination. */
export function useManagerMembersAlumniActiveMembers(
  isOpen: boolean,
  scope: ManagerMembersAlumniTenantScope = {},
  params?: { search?: string; page?: number; limit?: number },
) {
  const tErrors = useTranslations('manager.manager_alumni.errors');
  const tenantScope = useMemo(
    () => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }),
    [scope.tenantId, scope.branchId, scope.userId],
  );
  const queryParams = useMemo(
    () => ({
      search: params?.search?.trim() || undefined,
      page: Math.max(1, params?.page ?? 1),
      limit: Math.max(1, Math.min(100, params?.limit ?? DEFAULT_ACTIVE_MEMBERS_LIMIT)),
    }),
    [params?.search, params?.page, params?.limit],
  );

  const membersQuery = useQuery({
    queryKey: [...MANAGER_MEMBERS_ALUMNI_QUERY_KEYS.activeMembers(tenantScope), queryParams] as const,
    enabled: isOpen,
    staleTime: 30_000,
    queryFn: async (): Promise<AlumniStudentOption[]> => {
      let res: Awaited<ReturnType<typeof fetchManagerAlumniActiveMembers>>;
      try {
        res = await fetchManagerAlumniActiveMembers(queryParams);
      } catch (err) {
        const meta = extractAlumniErrorMeta(err);
        const safeMsg = tErrors(resolveAlumniErrorKey(meta.statusCode, meta.errorCode, 'LOAD_FAILED'));
        logger.warn('Alumni active members query threw an error', { isErrorInstance: err instanceof Error, ...meta });
        toast.error(safeMsg, { id: 'alumni-members-load-error' });
        throw new AlumniRequestError(safeMsg, meta.statusCode, meta.errorCode);
      }
      if (!res.success || !res.data) {
        const statusCode = res.success ? undefined : res.statusCode;
        const errorCode = res.success ? 'EMPTY_DATA' : res.errorCode;
        const fallback = tErrors(resolveAlumniErrorKey(statusCode, errorCode, 'LOAD_FAILED'));
        const safeMsg = !res.success && isAlumniActionable4xx(statusCode, errorCode)
          ? resolveSafeApiErrorMessage(res.message, statusCode, fallback)
          : fallback;
        logger.warn('Failed to fetch alumni active members', { errorCode, statusCode });
        toast.error(safeMsg, { id: 'alumni-members-load-error' });
        throw new AlumniRequestError(safeMsg, statusCode, errorCode);
      }
      return parseArrayPayload(res.data).map((raw) => {
        const r = raw as Record<string, unknown>;
        return {
          id: String(r.memberCode ?? r.id ?? ''),
          memberUuid: typeof r.id === 'string' ? r.id : undefined,
          name: String(r.name ?? 'Member'),
          phone: String(r.phone ?? ''),
          seat: typeof r.seat === 'string' ? r.seat : undefined,
          securityDepositMinor: typeof r.heldDepositMinor === 'number' && r.heldDepositMinor > 0 ? Math.trunc(r.heldDepositMinor) : undefined,
          securityDeposit: typeof r.securityDeposit === 'number' && r.securityDeposit > 0 ? r.securityDeposit : undefined,
          dueFeeMinor: typeof r.dueFeeMinor === 'number' && r.dueFeeMinor > 0 ? Math.trunc(r.dueFeeMinor) : 0,
          unpaidFineMinor: typeof r.unpaidFineMinor === 'number' && r.unpaidFineMinor > 0 ? Math.trunc(r.unpaidFineMinor) : 0,
          department: typeof r.department === 'string' ? r.department : undefined,
          status: String(r.status ?? 'Active'),
        };
      });
    },
  });

  return membersQuery.data ?? EMPTY_MEMBERS;
}
