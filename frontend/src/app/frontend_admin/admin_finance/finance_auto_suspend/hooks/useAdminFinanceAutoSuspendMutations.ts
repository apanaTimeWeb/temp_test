'use client';
// DATA FLOW: useAdminFinanceAutoSuspendData -> useAdminFinanceAutoSuspendMutations -> admin_finance_auto_suspend.api -> backend.

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { toast } from 'sonner';
import {
  executeAdminAutoSuspend,
  restoreAdminSuspendedMember,
  upsertAdminAutoSuspendRules,
} from '@/app/frontend_admin/admin_finance/finance_auto_suspend/api/admin_finance_auto_suspend.api';
import { ADMIN_FINANCE_AUTO_SUSPEND_QUERY_KEYS } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/api/admin_finance_auto_suspend.query_keys';
import type { AdminFinanceAutoSuspendSuspendedStudent } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/types/AdminFinanceAutoSuspendTypes';
import { createIdempotencyKey } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';

interface AutoSuspendMutationArgs {
  scope: { branchId: string };
  selectedBranchId: string | undefined;
  fallbackBranchId: string | undefined;
  daysBeforeSuspend: number;
  maxConsecutiveAbsentDays?: number;
  releaseSeatOnSuspend?: boolean;
  memberUuidMap: Record<number, string>;
  onManualRestore: () => void;
}

export function useAdminFinanceAutoSuspendMutations({
  scope,
  selectedBranchId,
  fallbackBranchId,
  daysBeforeSuspend,
  maxConsecutiveAbsentDays,
  releaseSeatOnSuspend,
  memberUuidMap,
  onManualRestore,
}: AutoSuspendMutationArgs) {
  const t = useTranslations('ADMIN_FINANCE_AUTO_SUSPEND');
  const queryClient = useQueryClient();
  const restoreKeyRef = useRef<{ targetId: string; key: string } | null>(null);
  const graceKeyRef = useRef<{ cacheKey: string; key: string } | null>(null);
  const executeKeyRef = useRef<{ branchId: string; key: string } | null>(null);

  const restoreMutation = useMutation({
    mutationFn: ({ memberUuid, idempotencyKey }: { memberUuid: string; idempotencyKey: string; student: AdminFinanceAutoSuspendSuspendedStudent }) =>
      restoreAdminSuspendedMember(memberUuid, idempotencyKey),
    onSuccess: (_data, variables) => {
      restoreKeyRef.current = null;
      onManualRestore();
      void queryClient.invalidateQueries({ queryKey: ADMIN_FINANCE_AUTO_SUSPEND_QUERY_KEYS.suspendedMembers(scope) });
      void queryClient.invalidateQueries({ queryKey: ADMIN_FINANCE_AUTO_SUSPEND_QUERY_KEYS.rules(scope) });
      toast.success(t('STUDENT_RESTORED_SUCCESS', { name: variables.student.studentName, smartId: variables.student.smartId }), { id: 'admin-auto-suspend-restore' });
    },
    onError: (err) => {
      toast.error(err instanceof ApiResponseError ? err.message : t('RESTORE_FAILED'), { id: 'admin-auto-suspend-restore-error' });
    },
  });

  const graceMutation = useMutation({
    mutationFn: ({ branchId, nextDays, idempotencyKey }: { branchId: string; nextDays: number; idempotencyKey: string }) =>
      upsertAdminAutoSuspendRules(
        {
          branchId,
          overdueGraceDays: nextDays,
          ...(maxConsecutiveAbsentDays !== undefined ? { maxConsecutiveAbsentDays } : {}),
          ...(releaseSeatOnSuspend !== undefined ? { releaseSeatOnSuspend } : {}),
          enabled: true,
        },
        idempotencyKey,
      ),
    onSuccess: (_data, variables) => {
      graceKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_FINANCE_AUTO_SUSPEND_QUERY_KEYS.rules(scope) });
      toast.success(t('GRACE_UPDATED_SUCCESS', { days: variables.nextDays }), { id: 'admin-auto-suspend-rule-save' });
    },
    onError: (err) => {
      toast.error(err instanceof ApiResponseError ? err.message : t('GRACE_UPDATE_FAILED'), { id: 'admin-auto-suspend-rule-error' });
    },
  });

  const executeMutation = useMutation({
    mutationFn: ({ branchId, idempotencyKey }: { branchId: string; idempotencyKey: string }) =>
      executeAdminAutoSuspend(branchId, idempotencyKey),
    onSuccess: () => {
      executeKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_FINANCE_AUTO_SUSPEND_QUERY_KEYS.suspendedMembers(scope) });
      void queryClient.invalidateQueries({ queryKey: ADMIN_FINANCE_AUTO_SUSPEND_QUERY_KEYS.rules(scope) });
      toast.success(t('RUN_SUCCESS'), { id: 'admin-auto-suspend-run-success' });
    },
    onError: (err) => {
      toast.error(err instanceof ApiResponseError ? err.message : t('RUN_FAILED'), { id: 'admin-auto-suspend-run-error' });
    },
  });

  const handleRestoreStudent = (student: AdminFinanceAutoSuspendSuspendedStudent) => {
    const memberUuid = memberUuidMap[student.id];
    if (!memberUuid) {
      toast.error(t('RESTORE_ID_MISSING'), { id: 'admin-auto-suspend-restore-error' });
      return;
    }
    if (restoreKeyRef.current?.targetId !== memberUuid) restoreKeyRef.current = { targetId: memberUuid, key: createIdempotencyKey() };
    restoreMutation.mutate({ memberUuid, idempotencyKey: restoreKeyRef.current.key, student });
  };

  const resolveTargetBranchId = () =>
    selectedBranchId && selectedBranchId.toUpperCase() !== 'ALL' ? selectedBranchId : fallbackBranchId;

  const handleToggleGraceDays = () => {
    const nextDays = daysBeforeSuspend === 7 ? 3 : 7;
    const targetBranchId = resolveTargetBranchId();
    if (!targetBranchId) {
      toast.error(t('SELECT_BRANCH_TO_RUN'), { id: 'admin-auto-suspend-rule-error' });
      return;
    }
    const cacheKey = `${targetBranchId}:${nextDays}`;
    if (graceKeyRef.current?.cacheKey !== cacheKey) graceKeyRef.current = { cacheKey, key: createIdempotencyKey() };
    graceMutation.mutate({ branchId: targetBranchId, nextDays, idempotencyKey: graceKeyRef.current.key });
  };

  const handleRunAutoSuspend = () => {
    const targetBranchId = resolveTargetBranchId();
    if (!targetBranchId) {
      toast.error(t('SELECT_BRANCH_TO_RUN'), { id: 'admin-auto-suspend-run-error' });
      return;
    }
    if (executeKeyRef.current?.branchId !== targetBranchId) executeKeyRef.current = { branchId: targetBranchId, key: createIdempotencyKey() };
    executeMutation.mutate({ branchId: targetBranchId, idempotencyKey: executeKeyRef.current.key });
  };

  return {
    handleRestoreStudent,
    handleToggleGraceDays,
    handleRunAutoSuspend,
    isMutating: restoreMutation.isPending || graceMutation.isPending || executeMutation.isPending,
  };
}
