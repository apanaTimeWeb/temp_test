'use client';
// DATA FLOW: useAdminFinanceAutoSuspendData -> useAdminFinanceAutoSuspendMutations -> admin_finance_auto_suspend.api -> backend.

import {
  executeAdminAutoSuspend,
  restoreAdminSuspendedMember,
  upsertAdminAutoSuspendRules,
} from '@/app/frontend_admin/admin_finance/finance_auto_suspend/api/admin_finance_auto_suspend.api';
import {
  ADMIN_FINANCE_AUTO_SUSPEND_QUERY_KEYS,
  type AdminFinanceAutoSuspendQueryScope,
} from '@/app/frontend_admin/admin_finance/finance_auto_suspend/api/admin_finance_auto_suspend.query_keys';
import type { AdminFinanceAutoSuspendSuspendedStudent } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/types/AdminFinanceAutoSuspendTypes';
import { resolveAdminFinanceAutoSuspendErrorMessage } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/utils/resolveAdminFinanceAutoSuspendErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { toast } from '@/lib/toast';

interface AutoSuspendMutationArgs {
  scope: AdminFinanceAutoSuspendQueryScope;
  selectedBranchId: string | undefined;
  fallbackBranchId: string | undefined;
  enabled: boolean;
  daysBeforeSuspend: number;
  maxConsecutiveAbsentDays?: number;
  releaseSeatOnSuspend?: boolean;
  memberUuidMap: Record<number, string>;
  onManualRestore: (student: AdminFinanceAutoSuspendSuspendedStudent) => void;
}

export function useAdminFinanceAutoSuspendMutations({ scope, selectedBranchId, fallbackBranchId, enabled, daysBeforeSuspend, maxConsecutiveAbsentDays, releaseSeatOnSuspend, memberUuidMap, onManualRestore }: AutoSuspendMutationArgs) {
  const t = useTranslations('ADMIN_FINANCE_AUTO_SUSPEND');
  const queryClient = useQueryClient();
  const restoreKeyRef = useRef<{ targetId: string; key: string } | null>(null);
  const graceKeyRef = useRef<{ cacheKey: string; key: string } | null>(null);
  const executeKeyRef = useRef<{ branchId: string; key: string } | null>(null);

  const resolveError = (err: unknown, generic: string) =>
    resolveAdminFinanceAutoSuspendErrorMessage(err, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic });

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ADMIN_FINANCE_AUTO_SUSPEND_QUERY_KEYS.suspendedMembers(scope) });
    void queryClient.invalidateQueries({ queryKey: ADMIN_FINANCE_AUTO_SUSPEND_QUERY_KEYS.rules(scope) });
  };

  const restoreMutation = useMutation({
    mutationFn: ({ memberUuid, idempotencyKey }: { memberUuid: string; idempotencyKey: string; student: AdminFinanceAutoSuspendSuspendedStudent }) =>
      restoreAdminSuspendedMember(memberUuid, idempotencyKey),
    onSuccess: (_data, variables) => {
      restoreKeyRef.current = null;
      onManualRestore(variables.student);
      invalidateAll();
      toast.success(t('STUDENT_RESTORED_SUCCESS', { name: variables.student.studentName, smartId: variables.student.smartId }), { id: 'admin-auto-suspend-restore' });
    },
    onError: (err) => toast.error(resolveError(err, t('RESTORE_FAILED')), { id: 'admin-auto-suspend-restore-error' }),
  });

  const graceMutation = useMutation({
    mutationFn: ({ branchId, nextDays, nextMaxAbsentDays, nextEnabled, nextReleaseSeat, idempotencyKey }: { branchId: string; nextDays: number; nextMaxAbsentDays?: number; nextEnabled: boolean; nextReleaseSeat?: boolean; idempotencyKey: string }) =>
      upsertAdminAutoSuspendRules(
        { branchId, overdueGraceDays: nextDays, ...(nextMaxAbsentDays !== undefined ? { maxConsecutiveAbsentDays: nextMaxAbsentDays } : maxConsecutiveAbsentDays !== undefined ? { maxConsecutiveAbsentDays } : {}), ...(nextReleaseSeat !== undefined ? { releaseSeatOnSuspend: nextReleaseSeat } : {}), enabled: nextEnabled },
        idempotencyKey,
      ),
    onSuccess: (_data, variables) => {
      graceKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_FINANCE_AUTO_SUSPEND_QUERY_KEYS.rules(scope) });
      toast.success(t('GRACE_UPDATED_SUCCESS', { days: variables.nextDays }), { id: 'admin-auto-suspend-rule-save' });
    },
    onError: (err) => toast.error(resolveError(err, t('GRACE_UPDATE_FAILED')), { id: 'admin-auto-suspend-rule-error' }),
  });

  const executeMutation = useMutation({
    mutationFn: ({ branchId, idempotencyKey }: { branchId: string; idempotencyKey: string }) =>
      executeAdminAutoSuspend(branchId, idempotencyKey),
    onSuccess: () => {
      executeKeyRef.current = null;
      invalidateAll();
      toast.success(t('RUN_SUCCESS'), { id: 'admin-auto-suspend-run-success' });
    },
    onError: (err) => toast.error(resolveError(err, t('RUN_FAILED')), { id: 'admin-auto-suspend-run-error' }),
  });

  const isMutating = restoreMutation.isPending || graceMutation.isPending || executeMutation.isPending;

  const handleRestoreStudent = (student: AdminFinanceAutoSuspendSuspendedStudent) => {
    if (isMutating) return;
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

  const savePolicy = (patch: { nextDays?: number; nextMaxAbsentDays?: number; nextEnabled?: boolean; nextReleaseSeat?: boolean }) => {
    if (isMutating) return;
    const targetBranchId = resolveTargetBranchId();
    if (!targetBranchId) { toast.error(t('SELECT_BRANCH_TO_RUN'), { id: 'admin-auto-suspend-rule-error' }); return; }
    const nextDays = patch.nextDays ?? daysBeforeSuspend;
    const nextMaxAbsentDays = patch.nextMaxAbsentDays ?? maxConsecutiveAbsentDays;
    const nextEnabled = patch.nextEnabled ?? enabled;
    const nextReleaseSeat = patch.nextReleaseSeat ?? releaseSeatOnSuspend;
    const cacheKey = `${targetBranchId}:${nextDays}:${nextEnabled}:${nextReleaseSeat ?? ''}:${nextMaxAbsentDays ?? ''}`;
    if (graceKeyRef.current?.cacheKey !== cacheKey) graceKeyRef.current = { cacheKey, key: createIdempotencyKey() };
    graceMutation.mutate({ branchId: targetBranchId, nextDays, nextMaxAbsentDays, nextEnabled, nextReleaseSeat, idempotencyKey: graceKeyRef.current.key });
  };
  const handleToggleGraceDays = () => savePolicy({ nextDays: daysBeforeSuspend === 7 ? 3 : 7 });
  const handleToggleEnabled = () => savePolicy({ nextEnabled: !enabled });
  const handleToggleReleaseSeat = () => savePolicy({ nextReleaseSeat: !releaseSeatOnSuspend });
  const handleSavePolicyThresholds = (nextDays: number, nextMaxAbsentDays: number) => savePolicy({ nextDays, nextMaxAbsentDays });

  const handleRunAutoSuspend = () => {
    if (isMutating) return;
    const targetBranchId = resolveTargetBranchId();
    if (!targetBranchId) { toast.error(t('SELECT_BRANCH_TO_RUN'), { id: 'admin-auto-suspend-run-error' }); return; }
    if (executeKeyRef.current?.branchId !== targetBranchId) executeKeyRef.current = { branchId: targetBranchId, key: createIdempotencyKey() };
    executeMutation.mutate({ branchId: targetBranchId, idempotencyKey: executeKeyRef.current.key });
  };

  return { handleRestoreStudent, handleToggleGraceDays, handleToggleEnabled, handleToggleReleaseSeat, handleSavePolicyThresholds, handleRunAutoSuspend, isMutating };
}
