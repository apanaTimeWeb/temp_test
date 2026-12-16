'use client';

// DATA FLOW: Tenant scope -> TanStack Query v5 auto-suspend -> finance_auto_suspend.api -> backend.

import {
  fetchManagerAutoSuspendList,
  reinstateManagerAutoSuspendStudent,
  suspendManagerAutoSuspendStudent,
} from '@/app/frontend_manager/manager_finance/finance_auto_suspend/api/manager_finance_auto_suspend.api';
import { MANAGER_FINANCE_AUTO_SUSPEND_QUERY_KEYS } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/api/manager_finance_auto_suspend.query_keys';
import type {
  ManagerFinanceAutoSuspendConfig as Config,
  ManagerFinanceAutoSuspendSuspendedStudent as SuspendedStudent,
} from '@/app/frontend_manager/manager_finance/finance_auto_suspend/types/ManagerFinanceAutoSuspendTypes';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef } from 'react';
import { toast } from 'sonner';

const EMPTY_CONFIG: Config = {
  daysBeforeSuspend: 0,
  currentlySuspended: 0,
  autoRestoredThisMonth: 0,
  manualRestores: 0,
};

/** Manages live auto-suspend policy metrics, suspended students list, and reinstatement mutations. */
export function useManagerFinanceAutoSuspendData(libraryId?: string) {
  const queryClient = useQueryClient();
  const restoreKeyRef = useRef<{ id: string; key: string } | null>(null);
  const suspendKeyRef = useRef<{ id: string; key: string } | null>(null);

  const listKey = MANAGER_FINANCE_AUTO_SUSPEND_QUERY_KEYS.list(libraryId);

  const query = useQuery({
    queryKey: listKey,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: async () => {
      const res = await fetchManagerAutoSuspendList();
      if (!res.success) {
        const msg = res.message || 'Failed to load auto-suspend records';
        toast.error(msg, { id: 'autosuspend-load-error' });
        throw new Error(msg);
      }
      return res.data;
    },
  });

  const restoreMutation = useMutation({
    mutationFn: async (student: SuspendedStudent) => {
      const idStr = student.backendId ?? String(student.id);
      if (!restoreKeyRef.current || restoreKeyRef.current.id !== idStr) {
        restoreKeyRef.current = { id: idStr, key: createIdempotencyKey() };
      }
      const res = await reinstateManagerAutoSuspendStudent(idStr, restoreKeyRef.current.key);
      if (!res.success) throw new Error(res.message || 'Failed to reinstate student');
      return { res: res.data, student };
    },
    onSuccess: async ({ student }) => {
      restoreKeyRef.current = null;
      toast.success(`Student ${student.studentName} (${student.smartId}) restored and dues cleared!`, {
        id: 'autosuspend-restore-success',
      });
      await queryClient.invalidateQueries({ queryKey: MANAGER_FINANCE_AUTO_SUSPEND_QUERY_KEYS.all });
    },
  });

  const suspendMutation = useMutation({
    mutationFn: async (vars: { studentId: string; reason?: string }) => {
      if (!suspendKeyRef.current || suspendKeyRef.current.id !== vars.studentId) {
        suspendKeyRef.current = { id: vars.studentId, key: createIdempotencyKey() };
      }
      const res = await suspendManagerAutoSuspendStudent(vars.studentId, suspendKeyRef.current.key, vars.reason);
      if (!res.success) throw new Error(res.message || 'Failed to suspend student');
      return res.data;
    },
    onSuccess: async () => {
      suspendKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_FINANCE_AUTO_SUSPEND_QUERY_KEYS.all });
    },
  });

  const restoreStudent = useCallback(
    async (student: SuspendedStudent) => {
      try {
        await restoreMutation.mutateAsync(student);
        return true;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to reinstate student', {
          id: 'autosuspend-restore-error',
        });
        return false;
      }
    },
    [restoreMutation],
  );

  const suspendStudent = useCallback(
    async (student: SuspendedStudent, reason?: string) => {
      try {
        await suspendMutation.mutateAsync({
          studentId: student.backendId ?? String(student.id),
          reason,
        });
        toast.success(`Student ${student.studentName} (${student.smartId}) suspended.`, {
          id: 'autosuspend-suspend-success',
        });
        return true;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to suspend student', {
          id: 'autosuspend-suspend-error',
        });
        return false;
      }
    },
    [suspendMutation],
  );

  return {
    config: query.data?.config ?? EMPTY_CONFIG,
    suspended: query.data?.rows ?? [],
    restoreStudent,
    suspendStudent,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isRestoring: restoreMutation.isPending,
    isSuspending: suspendMutation.isPending,
    error: query.error instanceof Error ? query.error.message : null,
    refetch: query.refetch,
  };
}
