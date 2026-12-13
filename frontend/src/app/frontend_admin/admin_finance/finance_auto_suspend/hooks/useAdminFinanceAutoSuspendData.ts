'use client';
// DATA FLOW: AdminFinanceAutoSuspendPage -> useAdminFinanceAutoSuspendData -> admin_finance_auto_suspend.api -> backend.

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  executeAdminAutoSuspend,
  fetchAdminAutoSuspendRules,
  fetchAdminSuspendedMembers,
  restoreAdminSuspendedMember,
  upsertAdminAutoSuspendRules,
} from '@/app/frontend_admin/admin_finance/finance_auto_suspend/api/admin_finance_auto_suspend.api';
import { ADMIN_FINANCE_AUTO_SUSPEND_QUERY_KEYS } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/api/admin_finance_auto_suspend.query_keys';
import type {
  AdminFinanceAutoSuspendConfig,
  AdminFinanceAutoSuspendSuspendedStudent,
} from '@/app/frontend_admin/admin_finance/finance_auto_suspend/types/AdminFinanceAutoSuspendTypes';
import {
  ADMIN_FINANCE_DEFAULT_AUTO_SUSPEND_CONFIG,
  mapSuspendedMemberRow,
} from '@/app/frontend_admin/admin_finance/finance_auto_suspend/utils/adminFinanceAutoSuspendMapper';
import { createIdempotencyKey } from '@/lib/api';

export function useAdminFinanceAutoSuspendData(
  selectedBranchId: string | undefined,
  selectedBranchName: string | undefined,
  fallbackBranchId: string | undefined,
) {
  const t = useTranslations('ADMIN_FINANCE_AUTO_SUSPEND');
  const queryClient = useQueryClient();
  const [remindedStudents, setRemindedStudents] = useState<Record<number, string>>({});
  const [manualOverridesCount, setManualOverridesCount] = useState(0);

  const restoreKeyRef = useRef<{ targetId: string; key: string } | null>(null);
  const graceKeyRef = useRef<{ nextDays: number; key: string } | null>(null);
  const executeKeyRef = useRef<{ branchId: string; key: string } | null>(null);

  const scope = useMemo(
    () => ({ branchId: selectedBranchId ?? 'all' }),
    [selectedBranchId],
  );

  const rulesQuery = useQuery({
    queryKey: ADMIN_FINANCE_AUTO_SUSPEND_QUERY_KEYS.rules(scope),
    queryFn: () => fetchAdminAutoSuspendRules(selectedBranchId),
    placeholderData: keepPreviousData,
  });

  const membersQuery = useQuery({
    queryKey: ADMIN_FINANCE_AUTO_SUSPEND_QUERY_KEYS.suspendedMembers(scope),
    queryFn: () => fetchAdminSuspendedMembers(selectedBranchId),
    placeholderData: keepPreviousData,
  });

  const { suspended, memberUuidMap } = useMemo(() => {
    const rows = membersQuery.data ?? [];
    const uuidMap: Record<number, string> = {};
    const list = rows
      .filter((raw) => String(raw.status ?? '').toUpperCase() === 'SUSPENDED')
      .map((raw, idx) => mapSuspendedMemberRow(raw as Record<string, unknown>, idx, selectedBranchName, uuidMap));
    return { suspended: list, memberUuidMap: uuidMap };
  }, [membersQuery.data, selectedBranchName]);

  const config: AdminFinanceAutoSuspendConfig = useMemo(() => {
    const firstRule = rulesQuery.data?.[0];
    const graceDays = firstRule?.overdueGraceDays ?? firstRule?.graceDays ?? firstRule?.daysBeforeSuspend;
    return {
      ...ADMIN_FINANCE_DEFAULT_AUTO_SUSPEND_CONFIG,
      daysBeforeSuspend: typeof graceDays === 'number' ? graceDays : ADMIN_FINANCE_DEFAULT_AUTO_SUSPEND_CONFIG.daysBeforeSuspend,
      currentlySuspended: suspended.length,
      manualRestores: manualOverridesCount,
    };
  }, [rulesQuery.data, suspended.length, manualOverridesCount]);

  const restoreMutation = useMutation({
    mutationFn: ({ memberUuid, idempotencyKey }: { memberUuid: string; idempotencyKey: string; student: AdminFinanceAutoSuspendSuspendedStudent }) =>
      restoreAdminSuspendedMember(memberUuid, idempotencyKey),
    onSuccess: (_data, variables) => {
      restoreKeyRef.current = null;
      setManualOverridesCount((prev) => prev + 1);
      void queryClient.invalidateQueries({ queryKey: ADMIN_FINANCE_AUTO_SUSPEND_QUERY_KEYS.suspendedMembers(scope) });
      toast.success(
        t('STUDENT_RESTORED_SUCCESS', { name: variables.student.studentName, smartId: variables.student.smartId }),
        { id: 'admin-auto-suspend-restore' },
      );
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : t('RESTORE_FAILED'), { id: 'admin-auto-suspend-restore-error' });
    },
  });

  const graceMutation = useMutation({
    mutationFn: ({ branchId, nextDays, idempotencyKey }: { branchId?: string; nextDays: number; idempotencyKey: string }) =>
      upsertAdminAutoSuspendRules({ ...(branchId ? { branchId } : {}), overdueGraceDays: nextDays, enabled: true }, idempotencyKey),
    onSuccess: (_data, variables) => {
      graceKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_FINANCE_AUTO_SUSPEND_QUERY_KEYS.rules(scope) });
      toast.success(t('GRACE_UPDATED_SUCCESS', { days: variables.nextDays }), { id: 'admin-auto-suspend-rule-save' });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : t('GRACE_UPDATE_FAILED'), { id: 'admin-auto-suspend-rule-error' });
    },
  });

  const executeMutation = useMutation({
    mutationFn: ({ branchId, idempotencyKey }: { branchId: string; idempotencyKey: string }) =>
      executeAdminAutoSuspend(branchId, idempotencyKey),
    onSuccess: () => {
      executeKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_FINANCE_AUTO_SUSPEND_QUERY_KEYS.suspendedMembers(scope) });
      toast.success(t('RUN_SUCCESS'), { id: 'admin-auto-suspend-run-success' });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : t('RUN_FAILED'), { id: 'admin-auto-suspend-run-error' });
    },
  });

  const handleRestoreStudent = (student: AdminFinanceAutoSuspendSuspendedStudent) => {
    const memberUuid = memberUuidMap[student.id];
    if (!memberUuid) {
      toast.error(t('RESTORE_ID_MISSING'), { id: 'admin-auto-suspend-restore-error' });
      return;
    }
    if (restoreKeyRef.current?.targetId !== memberUuid) {
      restoreKeyRef.current = { targetId: memberUuid, key: createIdempotencyKey() };
    }
    restoreMutation.mutate({ memberUuid, idempotencyKey: restoreKeyRef.current.key, student });
  };

  const handleToggleGraceDays = () => {
    const nextDays = config.daysBeforeSuspend === 7 ? 3 : 7;
    const targetBranchId = selectedBranchId !== 'all' ? selectedBranchId : fallbackBranchId;
    if (graceKeyRef.current?.nextDays !== nextDays) {
      graceKeyRef.current = { nextDays, key: createIdempotencyKey() };
    }
    graceMutation.mutate({ branchId: targetBranchId, nextDays, idempotencyKey: graceKeyRef.current.key });
  };

  const handleRunAutoSuspend = () => {
    const targetBranchId = selectedBranchId !== 'all' ? selectedBranchId : fallbackBranchId;
    if (!targetBranchId) {
      toast.error(t('SELECT_BRANCH_TO_RUN'), { id: 'admin-auto-suspend-run-error' });
      return;
    }
    if (executeKeyRef.current?.branchId !== targetBranchId) {
      executeKeyRef.current = { branchId: targetBranchId, key: createIdempotencyKey() };
    }
    executeMutation.mutate({ branchId: targetBranchId, idempotencyKey: executeKeyRef.current.key });
  };

  const handleWhatsAppSentSuccess = (studentId: number) => {
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setRemindedStudents((prev) => ({ ...prev, [studentId]: timeStr }));
  };

  const refetch = async () => {
    await Promise.all([rulesQuery.refetch(), membersQuery.refetch()]);
  };

  return {
    config,
    suspended,
    remindedStudents,
    isLoading: rulesQuery.isPending || membersQuery.isPending,
    isError: rulesQuery.isError || membersQuery.isError,
    isMutating: restoreMutation.isPending || graceMutation.isPending || executeMutation.isPending,
    refetch,
    handleRestoreStudent,
    handleToggleGraceDays,
    handleRunAutoSuspend,
    handleWhatsAppSentSuccess,
  };
}
