'use client';

// DATA FLOW: Tenant scope -> TanStack Query v5 payment promises -> finance_payment_promises.api -> backend.

import { createManagerPaymentPromise, fetchManagerPaymentPromiseMembers, fetchManagerPaymentPromises, markManagerPaymentPromisePaid, updateManagerPaymentPromise } from '@/app/frontend_manager/manager_finance/finance_payment_promises/api/manager_finance_payment_promises.api';
import { MANAGER_FINANCE_PAYMENT_PROMISES_QUERY_KEYS } from '@/app/frontend_manager/manager_finance/finance_payment_promises/api/manager_finance_payment_promises.query_keys';
import type { ManagerFinancePaymentPromiseCandidate, ManagerFinancePaymentPromisesPaymentPromiseSample } from '@/app/frontend_manager/manager_finance/finance_payment_promises/types/ManagerFinancePaymentPromisesTypes';
import { resolvePaymentPromisesErrorKey, type PromiseErrorMessageKey } from '@/app/frontend_manager/manager_finance/finance_payment_promises/utils/ManagerFinancePaymentPromisesFormatting';
import { createIdempotencyKey } from '@/lib/api';
import { logger } from '@/lib/logger';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useRef, type SetStateAction } from 'react';
import { toast } from 'sonner';

const EMPTY_PROMISES: ManagerFinancePaymentPromisesPaymentPromiseSample[] = [];
const EMPTY_CANDIDATES: ManagerFinancePaymentPromiseCandidate[] = [];

class RequestError extends Error {
  constructor(public readonly code: PromiseErrorMessageKey) { super(code); this.name = 'RequestError'; }
}

/** Manages live payment promise records and mark-paid/create/update mutations via TanStack Query v5. */
export function useManagerFinancePaymentPromisesData(_todayDateStr: string, libraryId?: string) {
  const tErrors = useTranslations('manager.manager_payment_promises.errors');
  const queryClient = useQueryClient();
  const markPaidKeyRef = useRef<{ id: string; key: string } | null>(null);
  const createKeyRef = useRef<{ sig: string; key: string } | null>(null);
  const updateKeyRef = useRef<{ id: string; sig: string; key: string } | null>(null);
  const listKey = MANAGER_FINANCE_PAYMENT_PROMISES_QUERY_KEYS.list(libraryId);
  const errorText = useCallback((code: PromiseErrorMessageKey) => tErrors(code), [tErrors]);
  const invalidateAll = () => queryClient.invalidateQueries({ queryKey: MANAGER_FINANCE_PAYMENT_PROMISES_QUERY_KEYS.all });

  const query = useQuery({
    queryKey: listKey,
    staleTime: 30_000,
    queryFn: async (): Promise<ManagerFinancePaymentPromisesPaymentPromiseSample[]> => {
      const res = await fetchManagerPaymentPromises();
      if (!res.success) {
        logger.warn('manager_payment_promises.list_failed', { statusCode: res.statusCode, errorCode: res.errorCode, requestId: res.requestId });
        const key = resolvePaymentPromisesErrorKey(res.statusCode, res.errorCode, 'LOAD_FAILED');
        toast.error(errorText(key), { id: 'payment-promises-load-error' });
        throw new RequestError(key);
      }
      return res.data;
    },
  });

  const membersQuery = useQuery({
    queryKey: [...MANAGER_FINANCE_PAYMENT_PROMISES_QUERY_KEYS.all, 'members', libraryId ?? null] as const,
    staleTime: 60_000,
    queryFn: async (): Promise<ManagerFinancePaymentPromiseCandidate[]> => {
      const res = await fetchManagerPaymentPromiseMembers();
      if (!res.success) {
        logger.warn('manager_payment_promises.members_failed', { statusCode: res.statusCode, errorCode: res.errorCode, requestId: res.requestId });
        return [];
      }
      return res.data;
    },
  });

  const markPaidMutation = useMutation({
    mutationFn: async (promise: ManagerFinancePaymentPromisesPaymentPromiseSample) => {
      const idStr = promise.backendId ?? String(promise.id);
      if (markPaidKeyRef.current?.id !== idStr) markPaidKeyRef.current = { id: idStr, key: createIdempotencyKey() };
      const res = await markManagerPaymentPromisePaid(idStr, markPaidKeyRef.current.key);
      if (!res.success) {
        logger.warn('manager_payment_promises.mark_paid_failed', { statusCode: res.statusCode, errorCode: res.errorCode, requestId: res.requestId });
        throw new RequestError(resolvePaymentPromisesErrorKey(res.statusCode, res.errorCode, 'MARK_PAID_FAILED'));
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
        logger.warn('manager_payment_promises.create_failed', { statusCode: res.statusCode, errorCode: res.errorCode, requestId: res.requestId });
        throw new RequestError(resolvePaymentPromisesErrorKey(res.statusCode, res.errorCode, 'CREATE_FAILED'));
      }
      return res.data;
    },
    onSuccess: async () => { createKeyRef.current = null; await invalidateAll(); },
    onError: (err) => { toast.error(errorText(err instanceof RequestError ? err.code : 'CREATE_FAILED'), { id: 'payment-promises-create-error' }); },
  });

  const updateMutation = useMutation({
    mutationFn: async (vars: { id: string; body: { expectedDate?: string; promisedAmountMinor?: number; notes?: string } }) => {
      const sig = JSON.stringify(vars.body);
      if (updateKeyRef.current?.id !== vars.id || updateKeyRef.current.sig !== sig) updateKeyRef.current = { id: vars.id, sig, key: createIdempotencyKey() };
      const res = await updateManagerPaymentPromise(vars.id, vars.body, updateKeyRef.current.key);
      if (!res.success) {
        logger.warn('manager_payment_promises.update_failed', { statusCode: res.statusCode, errorCode: res.errorCode, requestId: res.requestId });
        throw new RequestError(resolvePaymentPromisesErrorKey(res.statusCode, res.errorCode, 'UPDATE_FAILED'));
      }
      return res.data;
    },
    onSuccess: async () => { updateKeyRef.current = null; await invalidateAll(); },
    onError: (err) => { toast.error(errorText(err instanceof RequestError ? err.code : 'UPDATE_FAILED'), { id: 'payment-promises-update-error' }); },
  });

  const setPromisesList = useCallback(
    (updater: SetStateAction<ManagerFinancePaymentPromisesPaymentPromiseSample[]>) => {
      queryClient.setQueryData<ManagerFinancePaymentPromisesPaymentPromiseSample[]>(listKey, (prev = []) => (typeof updater === 'function' ? updater(prev) : updater));
    },
    [listKey, queryClient],
  );

  const markPromisePaid = useCallback(
    async (promise: ManagerFinancePaymentPromisesPaymentPromiseSample): Promise<{ ok: boolean; error?: string }> => {
      try {
        await markPaidMutation.mutateAsync(promise);
        return { ok: true };
      } catch (err) {
        const message = errorText(err instanceof RequestError ? err.code : 'MARK_PAID_FAILED');
        toast.error(message, { id: 'payment-promises-mark-paid-error' });
        return { ok: false, error: message };
      }
    },
    [errorText, markPaidMutation],
  );

  return {
    promisesList: query.data ?? EMPTY_PROMISES,
    memberCandidates: membersQuery.data ?? EMPTY_CANDIDATES,
    setPromisesList, markPromisePaid,
    createPromise: createMutation.mutateAsync, updatePromise: updateMutation.mutateAsync,
    isLoading: query.isPending, isFetching: query.isFetching,
    isCreating: createMutation.isPending, isUpdating: updateMutation.isPending,
    error: query.error ? errorText(query.error instanceof RequestError ? query.error.code : 'LOAD_FAILED') : null,
    refetch: query.refetch,
  };
}
