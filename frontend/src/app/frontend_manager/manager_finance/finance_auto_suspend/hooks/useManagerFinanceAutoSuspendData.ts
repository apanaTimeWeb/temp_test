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
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useRef } from 'react';
import { toast } from 'sonner';

const EMPTY_CONFIG: Config = { daysBeforeSuspend: 0, currentlySuspended: 0, autoRestoredThisMonth: 0, manualRestores: 0 };
const KNOWN_CODES = new Set([
  'UNAUTHORIZED', 'FORBIDDEN', 'NOT_FOUND', 'CONFLICT', 'RATE_LIMITED',
  'SERVER_ERROR', 'INVALID_RESPONSE_SCHEMA', 'LOAD_FAILED', 'REINSTATE_FAILED', 'SUSPEND_FAILED',
]);

export class ManagerFinanceAutoSuspendRequestError extends Error {
  constructor(readonly statusCode: number, readonly errorCode: string) {
    super(errorCode);
    this.name = 'ManagerFinanceAutoSuspendRequestError';
  }
}

/** Manages live auto-suspend policy metrics, suspended students list, and idempotent mutations. */
export function useManagerFinanceAutoSuspendData(libraryId?: string) {
  const queryClient = useQueryClient();
  const tUi = useTranslations('manager.manager_auto_suspend.ui');
  const tErrors = useTranslations('manager.manager_auto_suspend.errors');
  const restoreKeyRef = useRef<{ id: string; key: string } | null>(null);
  const suspendKeyRef = useRef<{ id: string; key: string } | null>(null);

  const resolveErrorText = useCallback(
    (err: unknown, fallback: 'LOAD_FAILED' | 'REINSTATE_FAILED' | 'SUSPEND_FAILED'): string =>
      err instanceof ManagerFinanceAutoSuspendRequestError && KNOWN_CODES.has(err.errorCode)
        ? tErrors(err.errorCode)
        : tErrors(fallback),
    [tErrors],
  );

  const query = useQuery({
    queryKey: MANAGER_FINANCE_AUTO_SUSPEND_QUERY_KEYS.list(libraryId),
    staleTime: 30_000,
    queryFn: async () => {
      const res = await fetchManagerAutoSuspendList();
      if (!res.success) throw new ManagerFinanceAutoSuspendRequestError(res.statusCode, res.errorCode || 'LOAD_FAILED');
      return res.data;
    },
  });

  const restoreMutation = useMutation({
    mutationFn: async (student: SuspendedStudent) => {
      const idStr = student.backendId ?? String(student.id);
      if (restoreKeyRef.current?.id !== idStr) restoreKeyRef.current = { id: idStr, key: createIdempotencyKey() };
      const res = await reinstateManagerAutoSuspendStudent(idStr, restoreKeyRef.current.key);
      if (!res.success) throw new ManagerFinanceAutoSuspendRequestError(res.statusCode, res.errorCode || 'REINSTATE_FAILED');
      return { res: res.data, student };
    },
    onSuccess: async ({ student }) => {
      restoreKeyRef.current = null;
      toast.success(tUi('toast_restore_success', { name: student.studentName, smartId: student.smartId }), { id: 'autosuspend-restore-success' });
      await queryClient.invalidateQueries({ queryKey: MANAGER_FINANCE_AUTO_SUSPEND_QUERY_KEYS.all });
    },
  });

  const suspendMutation = useMutation({
    mutationFn: async (vars: { studentId: string; reason?: string }) => {
      if (suspendKeyRef.current?.id !== vars.studentId) suspendKeyRef.current = { id: vars.studentId, key: createIdempotencyKey() };
      const res = await suspendManagerAutoSuspendStudent(vars.studentId, suspendKeyRef.current.key, vars.reason);
      if (!res.success) throw new ManagerFinanceAutoSuspendRequestError(res.statusCode, res.errorCode || 'SUSPEND_FAILED');
      return res.data;
    },
    onSuccess: async () => {
      suspendKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_FINANCE_AUTO_SUSPEND_QUERY_KEYS.all });
    },
  });

  const restoreStudent = useCallback(async (student: SuspendedStudent) => {
    try {
      await restoreMutation.mutateAsync(student);
      return true;
    } catch (err) {
      toast.error(resolveErrorText(err, 'REINSTATE_FAILED'), { id: 'autosuspend-restore-error' });
      return false;
    }
  }, [resolveErrorText, restoreMutation]);

  const suspendStudent = useCallback(async (student: SuspendedStudent, reason?: string) => {
    try {
      await suspendMutation.mutateAsync({ studentId: student.backendId ?? String(student.id), reason });
      toast.success(tUi('toast_suspend_success', { name: student.studentName, smartId: student.smartId }), { id: 'autosuspend-suspend-success' });
      return true;
    } catch (err) {
      toast.error(resolveErrorText(err, 'SUSPEND_FAILED'), { id: 'autosuspend-suspend-error' });
      return false;
    }
  }, [resolveErrorText, suspendMutation, tUi]);

  return {
    config: query.data?.config ?? EMPTY_CONFIG,
    suspended: query.data?.rows ?? [],
    restoreStudent,
    suspendStudent,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isRestoring: restoreMutation.isPending,
    isSuspending: suspendMutation.isPending,
    error: query.isError ? resolveErrorText(query.error, 'LOAD_FAILED') : null,
    refetch: query.refetch,
  };
}
