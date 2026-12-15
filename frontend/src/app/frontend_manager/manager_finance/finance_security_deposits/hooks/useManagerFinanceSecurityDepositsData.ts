'use client';

// DATA FLOW: Tenant scope -> TanStack Query v5 security deposits -> finance_security_deposits.api -> backend.

import {
  deductManagerSecurityDeposit,
  fetchManagerSecurityDeposits,
  refundManagerSecurityDeposit,
} from '@/app/frontend_manager/manager_finance/finance_security_deposits/api/manager_finance_security_deposits.api';
import { MANAGER_FINANCE_SECURITY_DEPOSITS_QUERY_KEYS } from '@/app/frontend_manager/manager_finance/finance_security_deposits/api/manager_finance_security_deposits.query_keys';
import type { ManagerFinanceSecurityDepositsSampleDeposit } from '@/app/frontend_manager/manager_finance/finance_security_deposits/types/ManagerFinanceSecurityDepositsComponentTypes';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef, type SetStateAction } from 'react';
import { toast } from 'sonner';

/** Manages live security deposit records and refund/deduction mutations via TanStack Query v5. */
export function useManagerFinanceSecurityDepositsData(libraryId?: string) {
  const queryClient = useQueryClient();
  const refundKeyRef = useRef<{ id: string; key: string } | null>(null);
  const deductKeyRef = useRef<{ id: string; key: string } | null>(null);

  const listKey = MANAGER_FINANCE_SECURITY_DEPOSITS_QUERY_KEYS.list(libraryId);

  const query = useQuery({
    queryKey: listKey,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: async (): Promise<ManagerFinanceSecurityDepositsSampleDeposit[]> => {
      const res = await fetchManagerSecurityDeposits();
      if (!res.success) {
        const msg = res.message || 'Failed to load security deposits';
        toast.error(msg, { id: 'security-deposits-load-error' });
        throw new Error(msg);
      }
      return res.data;
    },
  });

  const refundMutation = useMutation({
    mutationFn: async (vars: { target: ManagerFinanceSecurityDepositsSampleDeposit; paymentMode: string; reason?: string }) => {
      const idStr = vars.target.backendId ?? String(vars.target.id);
      if (!refundKeyRef.current || refundKeyRef.current.id !== idStr) {
        refundKeyRef.current = { id: idStr, key: createIdempotencyKey() };
      }
      const res = await refundManagerSecurityDeposit(idStr, vars.paymentMode, refundKeyRef.current.key, vars.reason);
      if (!res.success) throw new Error(res.message || 'Failed to refund deposit.');
      return res.data;
    },
    onSuccess: async () => {
      refundKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_FINANCE_SECURITY_DEPOSITS_QUERY_KEYS.all });
    },
  });

  const deductMutation = useMutation({
    mutationFn: async (vars: { target: ManagerFinanceSecurityDepositsSampleDeposit; amountMajor: number; reasonText: string }) => {
      const idStr = vars.target.backendId ?? String(vars.target.id);
      if (!deductKeyRef.current || deductKeyRef.current.id !== idStr) {
        deductKeyRef.current = { id: idStr, key: createIdempotencyKey() };
      }
      const res = await deductManagerSecurityDeposit(
        idStr,
        Math.max(1, Math.round(vars.amountMajor * 100)),
        vars.reasonText,
        deductKeyRef.current.key,
      );
      if (!res.success) throw new Error(res.message || 'Failed to record deduction.');
      return res.data;
    },
    onSuccess: async () => {
      deductKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_FINANCE_SECURITY_DEPOSITS_QUERY_KEYS.all });
    },
  });

  const depositsList = query.data ?? [];

  const setDepositsList = useCallback(
    (updater: SetStateAction<ManagerFinanceSecurityDepositsSampleDeposit[]>) => {
      queryClient.setQueryData<ManagerFinanceSecurityDepositsSampleDeposit[]>(listKey, (prev = []) =>
        typeof updater === 'function' ? updater(prev) : updater,
      );
    },
    [listKey, queryClient],
  );

  const refundDeposit = useCallback(
    async (
      target: ManagerFinanceSecurityDepositsSampleDeposit,
      paymentMode: string,
      reason?: string,
    ): Promise<{ ok: boolean; error?: string }> => {
      try {
        await refundMutation.mutateAsync({ target, paymentMode, reason });
        return { ok: true };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to refund deposit.';
        toast.error(msg, { id: 'security-deposits-refund-error' });
        return { ok: false, error: msg };
      }
    },
    [refundMutation],
  );

  const deductDeposit = useCallback(
    async (
      target: ManagerFinanceSecurityDepositsSampleDeposit,
      amountMajor: number,
      reasonText: string,
    ): Promise<{ ok: boolean; error?: string }> => {
      try {
        await deductMutation.mutateAsync({ target, amountMajor, reasonText });
        return { ok: true };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to record deduction.';
        toast.error(msg, { id: 'security-deposits-deduct-error' });
        return { ok: false, error: msg };
      }
    },
    [deductMutation],
  );

  return {
    depositsList,
    setDepositsList,
    refundDeposit,
    deductDeposit,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isRefunding: refundMutation.isPending,
    isDeducting: deductMutation.isPending,
    error: query.error instanceof Error ? query.error.message : null,
    refetch: query.refetch,
  };
}
