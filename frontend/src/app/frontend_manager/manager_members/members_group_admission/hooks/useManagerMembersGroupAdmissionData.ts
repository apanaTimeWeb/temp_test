'use client';

import {
  createManagerGroupAdmissionBatch,
  fetchManagerGroupAdmissionBatchesPage,
  fetchManagerGroupAdmissionOptions,
  type CreateManagerGroupAdmissionPayload,
  type GroupAdmissionOptionsPayload,
  type GroupBatchPageResult,
} from '@/app/frontend_manager/manager_members/members_group_admission/api/manager_members_group_admission.api';
import { MANAGER_MEMBERS_GROUP_ADMISSION_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_group_admission/api/manager_members_group_admission.query_keys';
import type { GroupStudentEntry } from '@/app/frontend_manager/manager_members/members_group_admission/components/manager_members_group_admission_forms/ManagerMembersGroupAdmissionManualModal';
import type { ManagerMembersGroupAdmissionTenantScope } from '@/app/frontend_manager/manager_members/members_group_admission/types/ManagerMembersGroupAdmissionTypes';
import {
  extractGroupErrorMeta,
  nextGroupIdempotencyKey,
  resolveGroupErrorKey,
} from '@/app/frontend_manager/manager_members/members_group_admission/utils/ManagerMembersGroupAdmissionFormatAndStorage';
import {
  buildGroupBatchPayload,
  type GroupBatchSubmitMeta,
} from '@/app/frontend_manager/manager_members/members_group_admission/utils/ManagerMembersGroupAdmissionPayloadBuilder';
import { createIdempotencyKey } from '@/lib/api';
import { logger } from '@/lib/logger';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef } from 'react';
import { toast } from 'sonner';

export type { GroupBatchSubmitMeta };

const EMPTY_GROUPS: GroupBatchPageResult['items'] = [];
const DEFAULT_BATCHES_LIMIT = 25;

/** DATA FLOW: Tenant scope -> TanStack Query v5 paginated batches + options queries -> idempotent POST mutation -> invalidated cache. */
export function useManagerMembersGroupAdmissionData(
  scope: ManagerMembersGroupAdmissionTenantScope = {},
  listParams?: { page?: number; limit?: number; search?: string },
) {
  const tErrors = useTranslations('manager.manager_group_admission.errors');
  const queryClient = useQueryClient();
  const batchKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const tenantScope = useMemo(
    () => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }),
    [scope.tenantId, scope.branchId, scope.userId],
  );
  const page = Math.max(1, listParams?.page ?? 1);
  const limit = Math.max(1, Math.min(100, listParams?.limit ?? DEFAULT_BATCHES_LIMIT));
  const search = listParams?.search?.trim() || undefined;
  const queryParams = useMemo(() => ({ page, limit, ...(search ? { search } : {}) }), [page, limit, search]);
  const batchesQuery = useQuery({
    queryKey: [...MANAGER_MEMBERS_GROUP_ADMISSION_QUERY_KEYS.batches(tenantScope), queryParams] as const,
    queryFn: () => fetchManagerGroupAdmissionBatchesPage(queryParams.page, queryParams.limit, queryParams.search),
    staleTime: 30_000,
  });
  const optionsQuery = useQuery({
    queryKey: MANAGER_MEMBERS_GROUP_ADMISSION_QUERY_KEYS.options(tenantScope),
    queryFn: fetchManagerGroupAdmissionOptions,
    staleTime: 60_000,
  });

  const createBatchMutation = useMutation({
    mutationFn: async (payload: CreateManagerGroupAdmissionPayload) => {
      const key = nextGroupIdempotencyKey(batchKeyRef, JSON.stringify(payload), createIdempotencyKey);
      return createManagerGroupAdmissionBatch(payload, key);
    },
    onSuccess: async () => {
      batchKeyRef.current = null;
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: MANAGER_MEMBERS_GROUP_ADMISSION_QUERY_KEYS.all(tenantScope) }),
        queryClient.invalidateQueries({ queryKey: ['manager', 'members', 'directory'] }),
      ]);
    },
    onError: (err) => {
      const meta = extractGroupErrorMeta(err);
      logger.warn('Failed to create group admission batch', meta);
      toast.error(tErrors(resolveGroupErrorKey(meta.statusCode, meta.errorCode)), { id: 'group-manual-error' });
    },
  });

  const recentGroups = batchesQuery.data?.items ?? EMPTY_GROUPS;
  const meta = batchesQuery.data?.meta ?? { total: recentGroups.length, page, limit, totalPages: Math.max(0, Math.ceil(recentGroups.length / limit)) };
  const admissionOptions: GroupAdmissionOptionsPayload | null = optionsQuery.data ?? null;

  const submitManualBatch = useCallback(
    async (confirmedBatchName: string, students: GroupStudentEntry[], submitMeta?: GroupBatchSubmitMeta): Promise<boolean> => {
      const opts = admissionOptions ?? (await optionsQuery.refetch()).data;
      const built = buildGroupBatchPayload(opts, confirmedBatchName, students, submitMeta);
      if (!built.ok) {
        toast.error(built.message || tErrors(built.errorKey), { id: 'group-manual-options-error' });
        return false;
      }
      try {
        await createBatchMutation.mutateAsync(built.payload);
        toast.success(`Group admission registered successfully! Enrolled ${built.payload.members.length} members.`, { id: 'group-manual-confirm' });
        return true;
      } catch (err) {
        logger.warn('Group admission batch rejected', { err: err instanceof Error ? err.message : 'UNKNOWN' });
        return false;
      }
    },
    [admissionOptions, createBatchMutation, optionsQuery, tErrors],
  );

  const refreshAll = useCallback(async () => {
    await Promise.all([batchesQuery.refetch(), optionsQuery.refetch()]);
  }, [batchesQuery, optionsQuery]);

  return {
    recentGroups, meta, admissionOptions, submitManualBatch, refreshBatches: refreshAll, refreshAll,
    isLoading: batchesQuery.isPending || optionsQuery.isPending,
    isError: batchesQuery.isError || optionsQuery.isError,
    error: batchesQuery.isError ? tErrors('LOAD_FAILED') : optionsQuery.isError ? tErrors('OPTIONS_INSUFFICIENT') : null,
    isSubmitting: createBatchMutation.isPending,
  };
}
