'use client';

// DATA FLOW: Tenant scope -> TanStack Query v5 security deposits -> finance_security_deposits.api -> backend.

import { deductManagerSecurityDeposit, fetchManagerSecurityDeposits, refundManagerSecurityDeposit } from '@/app/frontend_manager/manager_finance/finance_security_deposits/api/manager_finance_security_deposits.api';
import { MANAGER_FINANCE_SECURITY_DEPOSITS_QUERY_KEYS } from '@/app/frontend_manager/manager_finance/finance_security_deposits/api/manager_finance_security_deposits.query_keys';
import type { ManagerFinanceSecurityDepositsSampleDeposit } from '@/app/frontend_manager/manager_finance/finance_security_deposits/types/ManagerFinanceSecurityDepositsComponentTypes';
import { resolveDepositsErrorKey, type DepositsErrorMessageKey } from '@/app/frontend_manager/manager_finance/finance_security_deposits/utils/ManagerFinanceSecurityDepositsFormatting';
import { createIdempotencyKey } from '@/lib/api';
import { logger } from '@/lib/logger';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useRef, type SetStateAction } from 'react';
import { toast } from 'sonner';

const EMPTY_DEPOSITS: ManagerFinanceSecurityDepositsSampleDeposit[] = [];

class DepositRequestError extends Error {
  constructor(public readonly code: DepositsErrorMessageKey) { super(code); this.name = 'DepositRequestError'; }
}

/** Manages live security deposit records and refund/deduction mutations via TanStack Query v5. */
export function useManagerFinanceSecurityDepositsData(libraryId?: string) {
  const tErrors = useTranslations('manager.manager_security_deposits.errors');
  const queryClient = useQueryClient();
  const refundKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const deductKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const listKey = MANAGER_FINANCE_SECURITY_DEPOSITS_QUERY_KEYS.list(libraryId);
  const invalidateAll = () => queryClient.invalidateQueries({ queryKey: MANAGER_FINANCE_SECURITY_DEPOSITS_QUERY_KEYS.all });

  const query = useQuery({
    queryKey: listKey,
    staleTime: 30_000,
    queryFn: async (): Promise<ManagerFinanceSecurityDepositsSampleDeposit[]> => {
      const res = await fetchManagerSecurityDeposits();
      if (!res.success) {
        logger.warn('manager_security_deposits.list_failed', { statusCode: res.statusCode, errorCode: res.errorCode, requestId: res.requestId });
        const key = resolveDepositsErrorKey(res.statusCode, res.errorCode, 'LOAD_FAILED');
        toast.error(tErrors(key), { id: 'security-deposits-load-error' });
        throw new DepositRequestError(key);
      }
      return res.data;
    },
  });

  const refundMutation = useMutation({
    mutationFn: async (vars: { target: ManagerFinanceSecurityDepositsSampleDeposit; paymentMode: string; reason?: string }) => {
      const idStr = vars.target.backendId ?? String(vars.target.id);
      const fp = `${idStr}|${vars.paymentMode}|${vars.reason ?? ''}`;
      if (refundKeyRef.current?.fp !== fp) refundKeyRef.current = { fp, key: createIdempotencyKey() };
      const res = await refundManagerSecurityDeposit(idStr, vars.paymentMode, refundKeyRef.current.key, vars.reason);
      if (!res.success) {
        logger.warn('manager_security_deposits.refund_failed', { statusCode: res.statusCode, errorCode: res.errorCode, requestId: res.requestId });
        throw new DepositRequestError(resolveDepositsErrorKey(res.statusCode, res.errorCode, 'REFUND_FAILED'));
      }
      return res.data;
    },
    onSuccess: async () => { refundKeyRef.current = null; await invalidateAll(); },
  });

  const deductMutation = useMutation({
    mutationFn: async (vars: { target: ManagerFinanceSecurityDepositsSampleDeposit; amountMajor: number; reasonText: string }) => {
      const idStr = vars.target.backendId ?? String(vars.target.id);
      const amountMinor = Math.max(1, Math.round(vars.amountMajor * 100));
      const fp = `${idStr}|${amountMinor}|${vars.reasonText}`;
      if (deductKeyRef.current?.fp !== fp) deductKeyRef.current = { fp, key: createIdempotencyKey() };
      const res = await deductManagerSecurityDeposit(idStr, amountMinor, vars.reasonText, deductKeyRef.current.key);
      if (!res.success) {
        logger.warn('manager_security_deposits.deduct_failed', { statusCode: res.statusCode, errorCode: res.errorCode, requestId: res.requestId });
        throw new DepositRequestError(resolveDepositsErrorKey(res.statusCode, res.errorCode, 'DEDUCT_FAILED'));
      }
      return res.data;
    },
    onSuccess: async () => { deductKeyRef.current = null; await invalidateAll(); },
  });

  const setDepositsList = useCallback(
    (updater: SetStateAction<ManagerFinanceSecurityDepositsSampleDeposit[]>) => {
      queryClient.setQueryData<ManagerFinanceSecurityDepositsSampleDeposit[]>(listKey, (prev = []) => (typeof updater === 'function' ? updater(prev) : updater));
    },
    [listKey, queryClient],
  );

  const refundDeposit = useCallback(
    async (target: ManagerFinanceSecurityDepositsSampleDeposit, paymentMode: string, reason?: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        await refundMutation.mutateAsync({ target, paymentMode, reason });
        return { ok: true };
      } catch (err) {
        const msg = tErrors(err instanceof DepositRequestError ? err.code : 'REFUND_FAILED');
        toast.error(msg, { id: 'security-deposits-refund-error' });
        return { ok: false, error: msg };
      }
    },
    [refundMutation, tErrors],
  );

  const deductDeposit = useCallback(
    async (target: ManagerFinanceSecurityDepositsSampleDeposit, amountMajor: number, reasonText: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        await deductMutation.mutateAsync({ target, amountMajor, reasonText });
        return { ok: true };
      } catch (err) {
        const msg = tErrors(err instanceof DepositRequestError ? err.code : 'DEDUCT_FAILED');
        toast.error(msg, { id: 'security-deposits-deduct-error' });
        return { ok: false, error: msg };
      }
    },
    [deductMutation, tErrors],
  );

  return {
    depositsList: query.data ?? EMPTY_DEPOSITS,
    setDepositsList, refundDeposit, deductDeposit,
    isLoading: query.isPending, isFetching: query.isFetching,
    isRefunding: refundMutation.isPending, isDeducting: deductMutation.isPending,
    error: query.error ? tErrors(query.error instanceof DepositRequestError ? query.error.code : 'LOAD_FAILED') : null,
    refetch: query.refetch,
  };
}
