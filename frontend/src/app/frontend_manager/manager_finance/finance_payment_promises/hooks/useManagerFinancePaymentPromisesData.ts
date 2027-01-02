'use client';
// DATA FLOW: Tenant scope (library/branch/user) -> TanStack Query v5 payment promises -> finance_payment_promises.api -> backend.

import { createManagerPaymentPromise, exportManagerPaymentPromisesReport, fetchManagerPaymentPromiseMembers, fetchManagerPaymentPromises, markManagerPaymentPromisePaid, updateManagerPaymentPromise } from '@/app/frontend_manager/manager_finance/finance_payment_promises/api/manager_finance_payment_promises.api';
import { MANAGER_FINANCE_PAYMENT_PROMISES_QUERY_KEYS } from '@/app/frontend_manager/manager_finance/finance_payment_promises/api/manager_finance_payment_promises.query_keys';
import type { ManagerFinancePaymentPromiseCandidate, ManagerFinancePaymentPromisesPaymentPromiseSample } from '@/app/frontend_manager/manager_finance/finance_payment_promises/types/ManagerFinancePaymentPromisesTypes';
import { resolvePaymentPromisesErrorKey, type PromiseErrorMessageKey } from '@/app/frontend_manager/manager_finance/finance_payment_promises/utils/ManagerFinancePaymentPromisesFormatting';
import { downloadServerPromisesCsv } from '@/app/frontend_manager/manager_finance/finance_payment_promises/utils/ManagerFinancePaymentPromisesHelpers';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StatusCodes } from 'http-status-codes';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef, type SetStateAction } from 'react';
import { toast } from '@/lib/toast';

const EMPTY_PROMISES: ManagerFinancePaymentPromisesPaymentPromiseSample[] = [];
const EMPTY_CANDIDATES: ManagerFinancePaymentPromiseCandidate[] = [];
const LIST_PAGE_LIMIT = 100; const LIST_MAX_PAGES = 10;

class RequestError extends Error {
  constructor(public readonly code: PromiseErrorMessageKey, public readonly safeMessage?: string) { super(safeMessage || code); this.name = 'RequestError'; }
}

/** Manages live payment promise records and mark-paid/create/update/export actions via TanStack Query v5. */
export function useManagerFinancePaymentPromisesData(_todayDateStr: string, libraryId?: string) {
  const tErrors = useTranslations('manager.manager_payment_promises.errors');
  const queryClient = useQueryClient();
  const currentUser = getCurrentUser('manager');
  const markPaidKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const createKeyRef = useRef<{ sig: string; key: string } | null>(null);
  const updateKeyRef = useRef<{ id: string; sig: string; key: string } | null>(null);
  const scope = useMemo(() => ({
    libraryId: libraryId ?? currentUser?.libraryId ?? currentUser?.tenantId,
    branchId: currentUser?.branchId ?? null,
    userId: currentUser?.userId,
  }), [libraryId, currentUser?.libraryId, currentUser?.tenantId, currentUser?.branchId, currentUser?.userId]);
  const listKey = MANAGER_FINANCE_PAYMENT_PROMISES_QUERY_KEYS.list(scope);
  const errorText = useCallback((code: PromiseErrorMessageKey) => tErrors(code), [tErrors]);
  const safeError = useCallback((res: { message?: string; statusCode?: number; errorCode?: string }, key: PromiseErrorMessageKey) => {
    const fallback = errorText(key);
    const code = res.statusCode ?? 0;
    if (code >= StatusCodes.BAD_REQUEST && code < StatusCodes.INTERNAL_SERVER_ERROR && code !== StatusCodes.UNAUTHORIZED && res.errorCode !== 'INVALID_RESPONSE_SCHEMA') {
      return resolveSafeApiErrorMessage(res.message, code, fallback);
    }
    return fallback;
  }, [errorText]);
  const invalidateAll = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: MANAGER_FINANCE_PAYMENT_PROMISES_QUERY_KEYS.all }),
    queryClient.invalidateQueries({ queryKey: ['manager', 'finance', 'trust_scores'] }),
    queryClient.invalidateQueries({ queryKey: ['manager_dashboard_overview'] }),
    queryClient.invalidateQueries({ queryKey: ['manager', 'finance', 'collect_fee'] }),
    queryClient.invalidateQueries({ queryKey: ['manager', 'finance', 'subscriptions'] }),
  ]);

  const query = useQuery({
    queryKey: listKey,
    staleTime: 30_000,
    queryFn: async (): Promise<ManagerFinancePaymentPromisesPaymentPromiseSample[]> => {
      const collected: ManagerFinancePaymentPromisesPaymentPromiseSample[] = [];
      for (let page = 1; page <= LIST_MAX_PAGES; page += 1) {
        const res = await fetchManagerPaymentPromises({ page, limit: LIST_PAGE_LIMIT });
        if (!res.success) {
          logger.warn('manager_payment_promises.list_failed', { statusCode: res.statusCode, errorCode: res.errorCode, requestId: res.requestId });
          const key = resolvePaymentPromisesErrorKey(res.statusCode, res.errorCode, 'LOAD_FAILED');
          const msg = safeError(res, key);
          toast.error(msg, { id: 'payment-promises-load-error' });
          throw new RequestError(key, msg);
        }
        collected.push(...res.data);
        const totalPages = res.meta?.totalPages;
        if (res.data.length < LIST_PAGE_LIMIT || (typeof totalPages === 'number' && page >= totalPages)) break;
      }
      return collected;
    },
  });

  const membersQuery = useQuery({
    queryKey: [...MANAGER_FINANCE_PAYMENT_PROMISES_QUERY_KEYS.all, 'members', scope.libraryId ?? 'active', scope.branchId ?? 'all', scope.userId ?? 'anon'] as const,
    staleTime: 60_000,
    queryFn: async (): Promise<ManagerFinancePaymentPromiseCandidate[]> => {
      const res = await fetchManagerPaymentPromiseMembers();
      if (!res.success) {
        logger.warn('manager_payment_promises.members_failed', { statusCode: res.statusCode, errorCode: res.errorCode, requestId: res.requestId });
        const key = resolvePaymentPromisesErrorKey(res.statusCode, res.errorCode, 'LOAD_FAILED');
        const msg = safeError(res, key);
        toast.error(msg, { id: 'payment-promises-members-error' });
        throw new RequestError(key, msg);
      }
      return res.data;
    },
  });

  const markPaidMutation = useMutation({
    mutationFn: async (v: { promise: ManagerFinancePaymentPromisesPaymentPromiseSample; mode: 'CASH' | 'UPI' | 'CARD' | 'BANK'; txnId?: string }) => {
      const idStr = v.promise.backendId ?? String(v.promise.id);
      const fp = `${idStr}|${v.mode}|${v.txnId ?? ''}`;
      if (markPaidKeyRef.current?.fp !== fp) markPaidKeyRef.current = { fp, key: createIdempotencyKey() };
      const res = await markManagerPaymentPromisePaid(idStr, markPaidKeyRef.current.key, { mode: v.mode, txnId: v.txnId });
      if (!res.success) {
        const key = resolvePaymentPromisesErrorKey(res.statusCode, res.errorCode, 'MARK_PAID_FAILED');
        throw new RequestError(key, safeError(res, key));
      }
      return res.data;
    },
    onSuccess: async () => { markPaidKeyRef.current = null; await invalidateAll(); },
  });

  const createMutation = useMutation({
    mutationFn: async (body: { memberId: string; promisedAmountMinor: number; expectedDate: string; notes?: string }) => {
      const sig = JSON.stringify(body);
      if (createKeyRef.current?.sig !== sig) createKeyRef.current = { sig, key: createIdempotencyKey() };
      const res = await createManagerPaymentPromise(body, createKeyRef.current.key);
      if (!res.success) {
        const key = resolvePaymentPromisesErrorKey(res.statusCode, res.errorCode, 'CREATE_FAILED');
        throw new RequestError(key, safeError(res, key));
      }
      return res.data;
    },
    onSuccess: async () => { createKeyRef.current = null; await invalidateAll(); },
    onError: (err) => { toast.error(err instanceof RequestError ? (err.safeMessage ?? errorText(err.code)) : errorText('CREATE_FAILED'), { id: 'payment-promises-create-error' }); },
  });

  const updateMutation = useMutation({
    mutationFn: async (vars: { id: string; body: { expectedDate?: string; promisedAmountMinor?: number; notes?: string } }) => {
      const sig = JSON.stringify(vars.body);
      if (updateKeyRef.current?.id !== vars.id || updateKeyRef.current.sig !== sig) updateKeyRef.current = { id: vars.id, sig, key: createIdempotencyKey() };
      const res = await updateManagerPaymentPromise(vars.id, vars.body, updateKeyRef.current.key);
      if (!res.success) {
        const key = resolvePaymentPromisesErrorKey(res.statusCode, res.errorCode, 'UPDATE_FAILED');
        throw new RequestError(key, safeError(res, key));
      }
      return res.data;
    },
    onSuccess: async () => { updateKeyRef.current = null; await invalidateAll(); },
    onError: (err) => { toast.error(err instanceof RequestError ? (err.safeMessage ?? errorText(err.code)) : errorText('UPDATE_FAILED'), { id: 'payment-promises-update-error' }); },
  });

  const setPromisesList = useCallback((updater: SetStateAction<ManagerFinancePaymentPromisesPaymentPromiseSample[]>) => {
    queryClient.setQueryData<ManagerFinancePaymentPromisesPaymentPromiseSample[]>(listKey, (prev = []) => (typeof updater === 'function' ? updater(prev) : updater));
  }, [listKey, queryClient]);

  const markPromisePaid = useCallback(async (promise: ManagerFinancePaymentPromisesPaymentPromiseSample, mode: 'CASH' | 'UPI' | 'CARD' | 'BANK' = 'CASH', txnId?: string): Promise<{ ok: boolean; error?: string }> => {
    try { await markPaidMutation.mutateAsync({ promise, mode, txnId }); return { ok: true }; }
    catch (err) {
      const message = err instanceof RequestError ? (err.safeMessage ?? errorText(err.code)) : errorText('MARK_PAID_FAILED');
      toast.error(message, { id: 'payment-promises-mark-paid-error' });
      return { ok: false, error: message };
    }
  }, [errorText, markPaidMutation]);

  const exportPromisesCsv = useCallback(async (params?: { status?: string; search?: string }): Promise<{ ok: boolean; count?: number; error?: string }> => {
    const res = await exportManagerPaymentPromisesReport(params);
    if (!res.success) {
      const message = safeError(res, resolvePaymentPromisesErrorKey(res.statusCode, res.errorCode, 'LOAD_FAILED'));
      toast.error(message, { id: 'payment-promises-export-error' });
      return { ok: false, error: message };
    }
    downloadServerPromisesCsv(res.data.filename, res.data.csv);
    return { ok: true, count: res.data.count };
  }, [safeError]);
  return {
    promisesList: query.data ?? EMPTY_PROMISES, memberCandidates: membersQuery.data ?? EMPTY_CANDIDATES,
    setPromisesList, markPromisePaid, exportPromisesCsv,
    createPromise: createMutation.mutateAsync, updatePromise: updateMutation.mutateAsync,
    isLoading: query.isPending, isFetching: query.isFetching, isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending, isMarkingPaid: markPaidMutation.isPending,
    error: query.error ? (query.error instanceof RequestError ? (query.error.safeMessage ?? errorText(query.error.code)) : errorText('LOAD_FAILED')) : null, refetch: query.refetch,
  };
}
