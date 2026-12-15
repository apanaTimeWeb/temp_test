'use client';

import {
  createManagerAlumniRecord,
  deleteManagerAlumniRecord,
  fetchManagerAlumniActiveMembers,
  fetchManagerAlumniRecords,
} from '@/app/frontend_manager/manager_members/members_alumni/api/manager_members_alumni.api';
import { MANAGER_MEMBERS_ALUMNI_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_alumni/api/manager_members_alumni.query_keys';
import type { AlumniStudentOption, MembersAlumniRow } from '@/app/frontend_manager/manager_members/members_alumni/types/ManagerMembersAlumniComponentTypes';
import type { ManagerMembersAlumniTenantScope } from '@/app/frontend_manager/manager_members/members_alumni/types/ManagerMembersAlumniTypes';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef, type SetStateAction } from 'react';
import { toast } from 'sonner';

/** DATA FLOW: Tenant scope -> TanStack Query v5 alumni & active-members queries -> idempotent POST mutation -> cache reconciliation. */

function parseArrayPayload(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)) {
    return (data as { items: unknown[] }).items;
  }
  return [];
}

/** Manages live alumni records and idempotent alumni creation mutations via TanStack Query v5. */
export function useManagerMembersAlumniData(scope: ManagerMembersAlumniTenantScope = {}) {
  const tErrors = useTranslations('manager.manager_alumni.errors');
  const queryClient = useQueryClient();
  const createKeyRef = useRef<string | null>(null);
  const deleteKeyRef = useRef<string | null>(null);

  const tenantScope = useMemo(
    () => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }),
    [scope.tenantId, scope.branchId, scope.userId],
  );

  const recordsQuery = useQuery({
    queryKey: MANAGER_MEMBERS_ALUMNI_QUERY_KEYS.records(tenantScope),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: async (): Promise<MembersAlumniRow[]> => {
      const res = await fetchManagerAlumniRecords();
      if (!res.success) {
        const msg = res.message || tErrors('LOAD_FAILED');
        toast.error(msg, { id: 'alumni-load-error' });
        throw new Error(msg);
      }
      return parseArrayPayload(res.data) as MembersAlumniRow[];
    },
  });

  const records = recordsQuery.data ?? [];

  const setRecords = useCallback(
    (updater: SetStateAction<MembersAlumniRow[]>) => {
      queryClient.setQueryData<MembersAlumniRow[]>(
        MANAGER_MEMBERS_ALUMNI_QUERY_KEYS.records(tenantScope),
        (prev = []) => (typeof updater === 'function' ? updater(prev) : updater),
      );
    },
    [queryClient, tenantScope],
  );

  const createMutation = useMutation({
    mutationFn: async (newRecord: MembersAlumniRow) => {
      const key = createKeyRef.current ?? createIdempotencyKey();
      createKeyRef.current = key;
      const res = await createManagerAlumniRecord(
        {
          memberId: newRecord.memberId ?? newRecord.id,
          leftDate: newRecord.leftDate,
          duration: newRecord.duration,
          exam: newRecord.exam,
          currentStatus: newRecord.currentStatus,
          ...(newRecord.designation ? { designation: newRecord.designation } : {}),
          ...(newRecord.testimonial ? { testimonial: newRecord.testimonial } : {}),
          ...(newRecord.depositSettlementStatus ? { depositSettlementStatus: newRecord.depositSettlementStatus } : {}),
          ...(typeof newRecord.depositAmount === 'number' && newRecord.depositAmount > 0
            ? { depositAmountMinor: Math.round(newRecord.depositAmount * 100) }
            : {}),
        },
        key,
      );
      if (!res.success || !res.data || typeof res.data !== 'object') {
        throw new Error(res.message || tErrors('CREATE_FAILED'));
      }
      return { ...newRecord, id: String(res.data.id ?? newRecord.id) };
    },
    onSuccess: async () => {
      createKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_MEMBERS_ALUMNI_QUERY_KEYS.records(tenantScope) });
    },
    onError: (err) => {
      toast.error(err instanceof Error && err.message ? err.message : tErrors('CREATE_FAILED'), {
        id: 'alumni-create-error',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const key = deleteKeyRef.current ?? createIdempotencyKey();
      deleteKeyRef.current = key;
      const res = await deleteManagerAlumniRecord(id, key);
      if (!res.success) {
        throw new Error(res.message || tErrors('DELETE_FAILED'));
      }
      return res.data;
    },
    onSuccess: async () => {
      deleteKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_MEMBERS_ALUMNI_QUERY_KEYS.records(tenantScope) });
    },
    onError: (err) => {
      toast.error(err instanceof Error && err.message ? err.message : tErrors('DELETE_FAILED'), {
        id: 'alumni-delete-error',
      });
    },
  });

  const createAlumni = useCallback(
    async (newRecord: MembersAlumniRow): Promise<{ ok: boolean; record?: MembersAlumniRow; error?: string }> => {
      createKeyRef.current = createIdempotencyKey();
      try {
        const created = await createMutation.mutateAsync(newRecord);
        return { ok: true, record: created };
      } catch (err) {
        const msg = err instanceof Error && err.message ? err.message : tErrors('CREATE_FAILED');
        return { ok: false, error: msg };
      }
    },
    [createMutation, tErrors],
  );

  const deleteAlumni = useCallback(
    async (id: string): Promise<{ ok: boolean; error?: string }> => {
      deleteKeyRef.current = createIdempotencyKey();
      try {
        await deleteMutation.mutateAsync(id);
        return { ok: true };
      } catch (err) {
        const msg = err instanceof Error && err.message ? err.message : tErrors('DELETE_FAILED');
        return { ok: false, error: msg };
      }
    },
    [deleteMutation, tErrors],
  );

  return {
    records,
    setRecords,
    createAlumni,
    deleteAlumni,
    isLoading: recordsQuery.isPending,
    isError: recordsQuery.isError,
    error: recordsQuery.error instanceof Error ? recordsQuery.error.message : null,
    refetch: recordsQuery.refetch,
    isMutating: createMutation.isPending || deleteMutation.isPending,
  };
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
      const res = await fetchManagerAlumniActiveMembers();
      if (!res.success || !res.data) {
        const msg = res.message || tErrors('LOAD_FAILED');
        toast.error(msg, { id: 'alumni-members-load-error' });
        throw new Error(msg);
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
