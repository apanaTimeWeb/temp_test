'use client';

import {
  createManagerAlumniRecord,
  deleteManagerAlumniRecord,
  fetchManagerAlumniRecords,
} from '@/app/frontend_manager/manager_members/members_alumni/api/manager_members_alumni.api';
import { MANAGER_MEMBERS_ALUMNI_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_alumni/api/manager_members_alumni.query_keys';
import type { MembersAlumniRow } from '@/app/frontend_manager/manager_members/members_alumni/types/ManagerMembersAlumniComponentTypes';
import type { ManagerMembersAlumniTenantScope } from '@/app/frontend_manager/manager_members/members_alumni/types/ManagerMembersAlumniTypes';
import { createIdempotencyKey } from '@/lib/api';
import { logger } from '@/lib/logger';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef, type SetStateAction } from 'react';
import { toast } from 'sonner';

export { useManagerMembersAlumniActiveMembers } from '@/app/frontend_manager/manager_members/members_alumni/hooks/useManagerMembersAlumniActiveMembers';

/** DATA FLOW: Tenant scope -> TanStack Query v5 alumni query -> idempotent POST/DELETE mutations -> cache reconciliation. */

function parseArrayPayload(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)) {
    return (data as { items: unknown[] }).items;
  }
  return [];
}

function toCreatePayload(row: MembersAlumniRow): Record<string, unknown> {
  return {
    memberId: row.memberId ?? row.id,
    leftDate: row.leftDate,
    duration: row.duration,
    exam: row.exam,
    currentStatus: row.currentStatus,
    ...(row.designation ? { designation: row.designation } : {}),
    ...(row.testimonial ? { testimonial: row.testimonial } : {}),
    ...(row.depositSettlementStatus ? { depositSettlementStatus: row.depositSettlementStatus } : {}),
    ...(typeof row.depositAmount === 'number' && row.depositAmount > 0 ? { depositAmountMinor: Math.round(row.depositAmount * 100) } : {}),
  };
}

/** Manages live alumni records and idempotent alumni create/delete mutations via TanStack Query v5. */
export function useManagerMembersAlumniData(scope: ManagerMembersAlumniTenantScope = {}) {
  const tErrors = useTranslations('manager.manager_alumni.errors');
  const queryClient = useQueryClient();
  const createKeyRef = useRef<string | null>(null);
  const deleteKeyRef = useRef<string | null>(null);

  const tenantScope = useMemo(
    () => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }),
    [scope.tenantId, scope.branchId, scope.userId],
  );
  const recordsKey = MANAGER_MEMBERS_ALUMNI_QUERY_KEYS.records(tenantScope);

  const recordsQuery = useQuery({
    queryKey: recordsKey,
    staleTime: 30_000,
    queryFn: async (): Promise<MembersAlumniRow[]> => {
      const safeMsg = tErrors('LOAD_FAILED');
      let res: Awaited<ReturnType<typeof fetchManagerAlumniRecords>>;
      try {
        res = await fetchManagerAlumniRecords();
      } catch (err) {
        logger.warn('Alumni records query threw an error', { isErrorInstance: err instanceof Error });
        toast.error(safeMsg, { id: 'alumni-load-error' });
        throw new Error(safeMsg);
      }
      if (!res.success) {
        logger.warn('Failed to fetch alumni records', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        toast.error(safeMsg, { id: 'alumni-load-error' });
        throw new Error(safeMsg);
      }
      return parseArrayPayload(res.data) as MembersAlumniRow[];
    },
  });

  const setRecords = useCallback(
    (updater: SetStateAction<MembersAlumniRow[]>) => {
      queryClient.setQueryData<MembersAlumniRow[]>(recordsKey, (prev = []) => (typeof updater === 'function' ? updater(prev) : updater));
    },
    [queryClient, recordsKey],
  );

  const createMutation = useMutation({
    mutationFn: async (newRecord: MembersAlumniRow) => {
      const key = (createKeyRef.current ??= createIdempotencyKey());
      const res = await createManagerAlumniRecord(toCreatePayload(newRecord), key);
      if (!res.success || !res.data || typeof res.data !== 'object') {
        logger.warn('Failed to create alumni record', { errorCode: res.success ? 'EMPTY_DATA' : res.errorCode });
        throw new Error(tErrors('CREATE_FAILED'));
      }
      return { ...newRecord, id: String(res.data.id ?? newRecord.id) };
    },
    onSuccess: async () => {
      createKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: recordsKey });
    },
    onError: () => toast.error(tErrors('CREATE_FAILED'), { id: 'alumni-create-error' }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const key = (deleteKeyRef.current ??= createIdempotencyKey());
      const res = await deleteManagerAlumniRecord(id, key);
      if (!res.success) {
        logger.warn('Failed to delete alumni record', { errorCode: res.errorCode, statusCode: res.statusCode });
        throw new Error(tErrors('DELETE_FAILED'));
      }
      return res.data;
    },
    onSuccess: async () => {
      deleteKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: recordsKey });
    },
    onError: () => toast.error(tErrors('DELETE_FAILED'), { id: 'alumni-delete-error' }),
  });

  const createAlumni = useCallback(async (newRecord: MembersAlumniRow): Promise<{ ok: boolean; record?: MembersAlumniRow; error?: string }> => {
    try { return { ok: true, record: await createMutation.mutateAsync(newRecord) }; } catch { return { ok: false, error: tErrors('CREATE_FAILED') }; }
  }, [createMutation, tErrors]);

  const deleteAlumni = useCallback(async (id: string): Promise<{ ok: boolean; error?: string }> => {
    try { await deleteMutation.mutateAsync(id); return { ok: true }; } catch { return { ok: false, error: tErrors('DELETE_FAILED') }; }
  }, [deleteMutation, tErrors]);

  return {
    records: recordsQuery.data ?? [],
    setRecords,
    createAlumni,
    deleteAlumni,
    isLoading: recordsQuery.isPending,
    isError: recordsQuery.isError,
    error: recordsQuery.isError ? tErrors('LOAD_FAILED') : null,
    refetch: recordsQuery.refetch,
    isMutating: createMutation.isPending || deleteMutation.isPending,
  };
}
