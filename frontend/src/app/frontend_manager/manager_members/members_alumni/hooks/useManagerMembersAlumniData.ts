'use client';

import {
  createManagerAlumniRecord,
  deleteManagerAlumniRecord,
  fetchManagerAlumniRecords,
} from '@/app/frontend_manager/manager_members/members_alumni/api/manager_members_alumni.api';
import { MANAGER_MEMBERS_ALUMNI_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_alumni/api/manager_members_alumni.query_keys';
import type { MembersAlumniRow } from '@/app/frontend_manager/manager_members/members_alumni/types/ManagerMembersAlumniComponentTypes';
import type { ManagerMembersAlumniTenantScope } from '@/app/frontend_manager/manager_members/members_alumni/types/ManagerMembersAlumniTypes';
import {
  AlumniRequestError,
  extractAlumniErrorMeta,
  nextAlumniIdempotencyKey,
  parseAlumniArrayPayload,
  resolveAlumniErrorKey,
  toAlumniCreatePayload,
} from '@/app/frontend_manager/manager_members/members_alumni/utils/ManagerMembersAlumniFormatting';
import { createIdempotencyKey } from '@/lib/api';
import { logger } from '@/lib/logger';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef, type SetStateAction } from 'react';
import { toast } from 'sonner';

export { useManagerMembersAlumniActiveMembers } from '@/app/frontend_manager/manager_members/members_alumni/hooks/useManagerMembersAlumniActiveMembers';

const EMPTY_RECORDS: MembersAlumniRow[] = [];

/** DATA FLOW: Tenant scope -> TanStack Query v5 alumni query -> idempotent POST/DELETE mutations -> cache reconciliation. */

/** Manages live alumni records and idempotent alumni create/delete mutations via TanStack Query v5. */
export function useManagerMembersAlumniData(scope: ManagerMembersAlumniTenantScope = {}) {
  const tErrors = useTranslations('manager.manager_alumni.errors');
  const queryClient = useQueryClient();
  const createKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const deleteKeyRef = useRef<{ fp: string; key: string } | null>(null);

  const tenantScope = useMemo(
    () => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }),
    [scope.tenantId, scope.branchId, scope.userId],
  );
  const recordsKey = MANAGER_MEMBERS_ALUMNI_QUERY_KEYS.records(tenantScope);

  const recordsQuery = useQuery({
    queryKey: recordsKey,
    staleTime: 30_000,
    queryFn: async (): Promise<MembersAlumniRow[]> => {
      let res: Awaited<ReturnType<typeof fetchManagerAlumniRecords>>;
      try {
        res = await fetchManagerAlumniRecords();
      } catch (err) {
        const meta = extractAlumniErrorMeta(err);
        const safeMsg = tErrors(resolveAlumniErrorKey(meta.statusCode, meta.errorCode, 'LOAD_FAILED'));
        logger.warn('Alumni records query threw an error', { isErrorInstance: err instanceof Error, ...meta });
        toast.error(safeMsg, { id: 'alumni-load-error' });
        throw new AlumniRequestError(safeMsg, meta.statusCode, meta.errorCode);
      }
      if (!res.success) {
        const safeMsg = tErrors(resolveAlumniErrorKey(res.statusCode, res.errorCode, 'LOAD_FAILED'));
        logger.warn('Failed to fetch alumni records', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        toast.error(safeMsg, { id: 'alumni-load-error' });
        throw new AlumniRequestError(safeMsg, res.statusCode, res.errorCode);
      }
      return parseAlumniArrayPayload(res.data) as MembersAlumniRow[];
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
      const payload = toAlumniCreatePayload(newRecord);
      const res = await createManagerAlumniRecord(payload, nextAlumniIdempotencyKey(createKeyRef, JSON.stringify(payload), createIdempotencyKey));
      if (!res.success || !res.data || typeof res.data !== 'object') {
        const statusCode = res.success ? undefined : res.statusCode;
        const errorCode = res.success ? 'EMPTY_DATA' : res.errorCode;
        const safeMsg = tErrors(resolveAlumniErrorKey(statusCode, errorCode, 'CREATE_FAILED'));
        logger.warn('Failed to create alumni record', { errorCode, statusCode });
        throw new AlumniRequestError(safeMsg, statusCode, errorCode);
      }
      return { ...newRecord, id: String(res.data.id ?? newRecord.id) };
    },
    onSuccess: async () => { createKeyRef.current = null; await queryClient.invalidateQueries({ queryKey: recordsKey }); },
    onError: (err) => toast.error(err instanceof AlumniRequestError ? err.message : tErrors('CREATE_FAILED'), { id: 'alumni-create-error' }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await deleteManagerAlumniRecord(id, nextAlumniIdempotencyKey(deleteKeyRef, id, createIdempotencyKey));
      if (!res.success) {
        const safeMsg = tErrors(resolveAlumniErrorKey(res.statusCode, res.errorCode, 'DELETE_FAILED'));
        logger.warn('Failed to delete alumni record', { errorCode: res.errorCode, statusCode: res.statusCode });
        throw new AlumniRequestError(safeMsg, res.statusCode, res.errorCode);
      }
      return res.data;
    },
    onSuccess: async () => { deleteKeyRef.current = null; await queryClient.invalidateQueries({ queryKey: recordsKey }); },
    onError: (err) => toast.error(err instanceof AlumniRequestError ? err.message : tErrors('DELETE_FAILED'), { id: 'alumni-delete-error' }),
  });

  const createAlumni = useCallback(async (newRecord: MembersAlumniRow): Promise<{ ok: boolean; record?: MembersAlumniRow; error?: string }> => {
    try { return { ok: true, record: await createMutation.mutateAsync(newRecord) }; } catch (err) {
      return { ok: false, error: err instanceof AlumniRequestError ? err.message : tErrors('CREATE_FAILED') };
    }
  }, [createMutation, tErrors]);

  const deleteAlumni = useCallback(async (id: string): Promise<{ ok: boolean; error?: string }> => {
    try { await deleteMutation.mutateAsync(id); return { ok: true }; } catch (err) {
      return { ok: false, error: err instanceof AlumniRequestError ? err.message : tErrors('DELETE_FAILED') };
    }
  }, [deleteMutation, tErrors]);

  const errorMessage = recordsQuery.isError
    ? recordsQuery.error instanceof AlumniRequestError ? recordsQuery.error.message : tErrors('LOAD_FAILED')
    : null;

  return {
    records: recordsQuery.data ?? EMPTY_RECORDS,
    setRecords, createAlumni, deleteAlumni,
    isLoading: recordsQuery.isPending,
    isError: recordsQuery.isError,
    error: errorMessage,
    refetch: recordsQuery.refetch,
    isMutating: createMutation.isPending || deleteMutation.isPending,
  };
}
