'use client';
// DATA FLOW: Tenant scope (library/branch/user) -> TanStack Query v5 security deposits -> finance_security_deposits.api -> backend.

import { createManagerSecurityDeposit, deductManagerSecurityDeposit, exportManagerSecurityDepositsReport, fetchManagerSecurityDeposits, refundManagerSecurityDeposit } from '@/app/frontend_manager/manager_finance/finance_security_deposits/api/manager_finance_security_deposits.api';
import { MANAGER_FINANCE_SECURITY_DEPOSITS_QUERY_KEYS } from '@/app/frontend_manager/manager_finance/finance_security_deposits/api/manager_finance_security_deposits.query_keys';
import type { ManagerFinanceSecurityDepositsSampleDeposit } from '@/app/frontend_manager/manager_finance/finance_security_deposits/types/ManagerFinanceSecurityDepositsComponentTypes';
import { resolveDepositsErrorKey, type DepositsErrorMessageKey } from '@/app/frontend_manager/manager_finance/finance_security_deposits/utils/ManagerFinanceSecurityDepositsFormatting';
import { downloadServerSecurityDepositsCsv } from '@/app/frontend_manager/manager_finance/finance_security_deposits/utils/ManagerFinanceSecurityDepositsHelpers';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { toast } from '@/lib/toast';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StatusCodes } from 'http-status-codes';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef, type SetStateAction } from 'react';

const EMPTY_DEPOSITS: ManagerFinanceSecurityDepositsSampleDeposit[] = [];
const LIST_PAGE_LIMIT = 100; const LIST_MAX_PAGES = 10;
const majorToMinorInt = (major: number): number => {
  if (!Number.isFinite(major) || major <= 0) return 0;
  const [w, f = '00'] = major.toFixed(2).split('.'); const b = BigInt(w) * 100n + BigInt(f.padEnd(2, '0'));
  return b > BigInt(Number.MAX_SAFE_INTEGER) ? Number.MAX_SAFE_INTEGER : Number(b);
};
class DepositRequestError extends Error {
  constructor(public readonly code: DepositsErrorMessageKey, public readonly safeMessage?: string) { super(safeMessage || code); this.name = 'DepositRequestError'; }
}
export interface RefundDepositOptions { reason?: string; referenceId?: string; deductionAmountMajor?: number; deductionReason?: string; }

/** Manages live paginated security deposit records, atomic refunds, validated deductions, and server CSV export. */
export function useManagerFinanceSecurityDepositsData(libraryId?: string) {
  const tErrors = useTranslations('manager.manager_security_deposits.errors');
  const queryClient = useQueryClient();
  const currentUser = getCurrentUser('manager');
  const refundKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const deductKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const collectKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const scope = useMemo(() => ({
    libraryId: libraryId ?? currentUser?.libraryId ?? currentUser?.tenantId,
    branchId: currentUser?.branchId ?? null, userId: currentUser?.userId,
  }), [libraryId, currentUser?.libraryId, currentUser?.tenantId, currentUser?.branchId, currentUser?.userId]);
  const listKey = MANAGER_FINANCE_SECURITY_DEPOSITS_QUERY_KEYS.list(scope);
  const invalidateAll = () => queryClient.invalidateQueries({ queryKey: MANAGER_FINANCE_SECURITY_DEPOSITS_QUERY_KEYS.all });
  const safeError = useCallback((res: { message?: string; statusCode?: number; errorCode?: string }, key: DepositsErrorMessageKey) => {
    const fallback = tErrors(key);
    const code = res.statusCode ?? 0;
    if (code >= StatusCodes.BAD_REQUEST && code < StatusCodes.INTERNAL_SERVER_ERROR && code !== StatusCodes.UNAUTHORIZED && res.errorCode !== 'INVALID_RESPONSE_SCHEMA') {
      return resolveSafeApiErrorMessage(res.message, code, fallback);
    }
    return fallback;
  }, [tErrors]);

  const query = useQuery({
    queryKey: listKey, staleTime: 30_000,
    queryFn: async (): Promise<ManagerFinanceSecurityDepositsSampleDeposit[]> => {
      const collected: ManagerFinanceSecurityDepositsSampleDeposit[] = [];
      for (let page = 1; page <= LIST_MAX_PAGES; page += 1) {
        const res = await fetchManagerSecurityDeposits({ page, limit: LIST_PAGE_LIMIT });
        if (!res.success) {
          logger.warn('manager_security_deposits.list_failed', { statusCode: res.statusCode, errorCode: res.errorCode, requestId: res.requestId });
          const key = resolveDepositsErrorKey(res.statusCode, res.errorCode, 'LOAD_FAILED');
          const msg = safeError(res, key);
          toast.error(msg, { id: 'security-deposits-load-error' });
          throw new DepositRequestError(key, msg);
        }
        collected.push(...res.data);
        const totalPages = res.meta?.totalPages;
        if (res.data.length < LIST_PAGE_LIMIT || (typeof totalPages === 'number' && page >= totalPages)) break;
      }
      return collected;
    },
  });

  const refundMutation = useMutation({
    mutationFn: async (vars: { target: ManagerFinanceSecurityDepositsSampleDeposit; paymentMode: string; options?: RefundDepositOptions }) => {
      const idStr = vars.target.backendId ?? String(vars.target.id);
      const rawDed = vars.options?.deductionAmountMajor;
      if (rawDed !== undefined && (!Number.isFinite(rawDed) || rawDed < 0)) throw new DepositRequestError('DEDUCT_FAILED');
      const deductionMinor = rawDed !== undefined && rawDed > 0 ? majorToMinorInt(rawDed) : undefined;
      const fp = `${idStr}|${vars.paymentMode}|${vars.options?.referenceId ?? ''}|${deductionMinor ?? 0}|${vars.options?.deductionReason ?? ''}`;
      if (refundKeyRef.current?.fp !== fp) refundKeyRef.current = { fp, key: createIdempotencyKey() };
      const res = await refundManagerSecurityDeposit(idStr, vars.paymentMode, refundKeyRef.current.key, vars.options?.reason, {
        referenceId: vars.options?.referenceId, deductionAmountMinor: deductionMinor, deductionReason: vars.options?.deductionReason,
      });
      if (!res.success) {
        logger.warn('manager_security_deposits.refund_failed', { statusCode: res.statusCode, errorCode: res.errorCode, requestId: res.requestId });
        const key = resolveDepositsErrorKey(res.statusCode, res.errorCode, 'REFUND_FAILED');
        throw new DepositRequestError(key, safeError(res, key));
      }
      return res.data;
    },
    onSuccess: async () => { refundKeyRef.current = null; await invalidateAll(); },
  });

  const deductMutation = useMutation({
    mutationFn: async (vars: { target: ManagerFinanceSecurityDepositsSampleDeposit; amountMajor: number; reasonText: string }) => {
      if (!Number.isFinite(vars.amountMajor) || vars.amountMajor <= 0) throw new DepositRequestError('DEDUCT_FAILED');
      const amountMinor = majorToMinorInt(vars.amountMajor);
      if (amountMinor < 1) throw new DepositRequestError('DEDUCT_FAILED');
      const idStr = vars.target.backendId ?? String(vars.target.id);
      const fp = `${idStr}|${amountMinor}|${vars.reasonText}`;
      if (deductKeyRef.current?.fp !== fp) deductKeyRef.current = { fp, key: createIdempotencyKey() };
      const res = await deductManagerSecurityDeposit(idStr, amountMinor, vars.reasonText, deductKeyRef.current.key);
      if (!res.success) {
        logger.warn('manager_security_deposits.deduct_failed', { statusCode: res.statusCode, errorCode: res.errorCode, requestId: res.requestId });
        const key = resolveDepositsErrorKey(res.statusCode, res.errorCode, 'DEDUCT_FAILED');
        throw new DepositRequestError(key, safeError(res, key));
      }
      return res.data;
    },
    onSuccess: async () => { deductKeyRef.current = null; await invalidateAll(); },
  });

  const collectMutation = useMutation({
    mutationFn: async (vars: { memberId: string; amountMajor: number; mode: string; seatCode?: string; collectedDate?: string }) => {
      if (!Number.isFinite(vars.amountMajor) || vars.amountMajor <= 0) throw new DepositRequestError('LOAD_FAILED');
      const depositAmountMinor = majorToMinorInt(vars.amountMajor);
      if (depositAmountMinor < 1) throw new DepositRequestError('LOAD_FAILED');
      const fp = `${vars.memberId}|${depositAmountMinor}|${vars.mode}|${vars.seatCode ?? ''}|${vars.collectedDate ?? ''}`;
      if (collectKeyRef.current?.fp !== fp) collectKeyRef.current = { fp, key: createIdempotencyKey() };
      const res = await createManagerSecurityDeposit({ memberId: vars.memberId, depositAmountMinor, mode: vars.mode, seatCode: vars.seatCode, collectedDate: vars.collectedDate }, collectKeyRef.current.key);
      if (!res.success) {
        logger.warn('manager_security_deposits.collect_failed', { statusCode: res.statusCode, errorCode: res.errorCode, requestId: res.requestId });
        const key = resolveDepositsErrorKey(res.statusCode, res.errorCode, 'LOAD_FAILED');
        throw new DepositRequestError(key, safeError(res, key));
      }
      return res.data;
    },
    onSuccess: async () => { collectKeyRef.current = null; await invalidateAll(); },
  });

  const runAction = useCallback(async <T,>(fn: () => Promise<T>, fallback: DepositsErrorMessageKey, toastId: string): Promise<{ ok: boolean; error?: string }> => {
    try { await fn(); return { ok: true }; } catch (err) {
      const msg = err instanceof DepositRequestError ? (err.safeMessage ?? tErrors(err.code)) : tErrors(fallback);
      toast.error(msg, { id: toastId }); return { ok: false, error: msg };
    }
  }, [tErrors]);
  const setDepositsList = useCallback((updater: SetStateAction<ManagerFinanceSecurityDepositsSampleDeposit[]>) => {
    queryClient.setQueryData<ManagerFinanceSecurityDepositsSampleDeposit[]>(listKey, (prev = []) => (typeof updater === 'function' ? updater(prev) : updater));
  }, [listKey, queryClient]);
  const refundDeposit = useCallback((target: ManagerFinanceSecurityDepositsSampleDeposit, paymentMode: string, options?: RefundDepositOptions) =>
    runAction(() => refundMutation.mutateAsync({ target, paymentMode, options }), 'REFUND_FAILED', 'security-deposits-refund-error'), [refundMutation, runAction]);
  const deductDeposit = useCallback((target: ManagerFinanceSecurityDepositsSampleDeposit, amountMajor: number, reasonText: string) =>
    runAction(() => deductMutation.mutateAsync({ target, amountMajor, reasonText }), 'DEDUCT_FAILED', 'security-deposits-deduct-error'), [deductMutation, runAction]);
  const collectDeposit = useCallback((vars: { memberId: string; amountMajor: number; mode: string; seatCode?: string; collectedDate?: string }) =>
    runAction(() => collectMutation.mutateAsync(vars), 'LOAD_FAILED', 'security-deposits-collect-error'), [collectMutation, runAction]);
  const exportDepositsCsv = useCallback(async (params?: { status?: string; search?: string }): Promise<{ ok: boolean; count?: number; error?: string }> => {
    const res = await exportManagerSecurityDepositsReport(params);
    if (!res.success) {
      const msg = safeError(res, resolveDepositsErrorKey(res.statusCode, res.errorCode, 'LOAD_FAILED'));
      toast.error(msg, { id: 'security-deposits-export-error' }); return { ok: false, error: msg };
    }
    downloadServerSecurityDepositsCsv(res.data.filename, res.data.csv); return { ok: true, count: res.data.count };
  }, [safeError]);

  return {
    depositsList: query.data ?? EMPTY_DEPOSITS, setDepositsList, collectDeposit, refundDeposit, deductDeposit, exportDepositsCsv,
    isLoading: query.isPending, isFetching: query.isFetching, isCollecting: collectMutation.isPending,
    isRefunding: refundMutation.isPending, isDeducting: deductMutation.isPending,
    error: query.error ? (query.error instanceof DepositRequestError ? (query.error.safeMessage ?? tErrors(query.error.code)) : tErrors('LOAD_FAILED')) : null, refetch: query.refetch,
  };
}
