'use client';

// DATA FLOW: Tenant scope -> TanStack Query v5 payment promises -> finance_payment_promises.api -> backend.

import {
  createManagerPaymentPromise,
  fetchManagerPaymentPromiseMembers,
  fetchManagerPaymentPromises,
  markManagerPaymentPromisePaid,
  updateManagerPaymentPromise,
} from '@/app/frontend_manager/manager_finance/finance_payment_promises/api/manager_finance_payment_promises.api';
import { MANAGER_FINANCE_PAYMENT_PROMISES_QUERY_KEYS } from '@/app/frontend_manager/manager_finance/finance_payment_promises/api/manager_finance_payment_promises.query_keys';
import type {
  ManagerFinancePaymentPromiseCandidate,
  ManagerFinancePaymentPromisesPaymentPromiseSample,
} from '@/app/frontend_manager/manager_finance/finance_payment_promises/types/ManagerFinancePaymentPromisesTypes';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef, type SetStateAction } from 'react';
import { toast } from 'sonner';

/** Manages live payment promise records and mark-paid/create/update mutations via TanStack Query v5. */
export function useManagerFinancePaymentPromisesData(_todayDateStr: string, libraryId?: string) {
  const queryClient = useQueryClient();
  const markPaidKeyRef = useRef<{ id: string; key: string } | null>(null);
  const createKeyRef = useRef<{ sig: string; key: string } | null>(null);
  const updateKeyRef = useRef<{ id: string; sig: string; key: string } | null>(null);

  const listKey = MANAGER_FINANCE_PAYMENT_PROMISES_QUERY_KEYS.list(libraryId);

  const query = useQuery({
    queryKey: listKey,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: async (): Promise<ManagerFinancePaymentPromisesPaymentPromiseSample[]> => {
      const res = await fetchManagerPaymentPromises();
      if (!res.success) {
        const msg = res.message || 'Failed to load payment promises';
        toast.error(msg, { id: 'payment-promises-load-error' });
        throw new Error(msg);
      }
      return res.data;
    },
  });

  const membersQuery = useQuery({
    queryKey: [...MANAGER_FINANCE_PAYMENT_PROMISES_QUERY_KEYS.all, 'members', libraryId ?? null] as const,
    staleTime: 60_000,
    queryFn: async (): Promise<ManagerFinancePaymentPromiseCandidate[]> => {
      const res = await fetchManagerPaymentPromiseMembers();
      if (!res.success) return [];
      return res.data;
    },
  });

  const markPaidMutation = useMutation({
    mutationFn: async (promise: ManagerFinancePaymentPromisesPaymentPromiseSample) => {
      const idStr = promise.backendId ?? String(promise.id);
      if (!markPaidKeyRef.current || markPaidKeyRef.current.id !== idStr) {
        markPaidKeyRef.current = { id: idStr, key: createIdempotencyKey() };
      }
      const res = await markManagerPaymentPromisePaid(idStr, markPaidKeyRef.current.key);
      if (!res.success) {
        throw new Error(res.message || 'Failed to mark promise paid.');
      }
      return res.data;
    },
    onSuccess: async () => {
      markPaidKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_FINANCE_PAYMENT_PROMISES_QUERY_KEYS.all });
    },
  });

  const createMutation = useMutation({
    mutationFn: async (body: { memberId: string; promisedAmountMinor: number; expectedDate: string; notes?: string }) => {
      const sig = JSON.stringify(body);
      if (!createKeyRef.current || createKeyRef.current.sig !== sig) {
        createKeyRef.current = { sig, key: createIdempotencyKey() };
      }
      const res = await createManagerPaymentPromise(body, createKeyRef.current.key);
      if (!res.success) throw new Error(res.message || 'Failed to create payment promise.');
      return res.data;
    },
    onSuccess: async () => {
      createKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_FINANCE_PAYMENT_PROMISES_QUERY_KEYS.all });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to create payment promise.', {
        id: 'payment-promises-create-error',
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (vars: { id: string; body: { expectedDate?: string; promisedAmountMinor?: number; notes?: string } }) => {
      const sig = JSON.stringify(vars.body);
      if (!updateKeyRef.current || updateKeyRef.current.id !== vars.id || updateKeyRef.current.sig !== sig) {
        updateKeyRef.current = { id: vars.id, sig, key: createIdempotencyKey() };
      }
      const res = await updateManagerPaymentPromise(vars.id, vars.body, updateKeyRef.current.key);
      if (!res.success) throw new Error(res.message || 'Failed to update payment promise.');
      return res.data;
    },
    onSuccess: async () => {
      updateKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_FINANCE_PAYMENT_PROMISES_QUERY_KEYS.all });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to update payment promise.', {
        id: 'payment-promises-update-error',
      });
    },
  });

  const promisesList = query.data ?? [];

  const setPromisesList = useCallback(
    (updater: SetStateAction<ManagerFinancePaymentPromisesPaymentPromiseSample[]>) => {
      queryClient.setQueryData<ManagerFinancePaymentPromisesPaymentPromiseSample[]>(listKey, (prev = []) =>
        typeof updater === 'function' ? updater(prev) : updater,
      );
    },
    [listKey, queryClient],
  );

  const markPromisePaid = useCallback(
    async (promise: ManagerFinancePaymentPromisesPaymentPromiseSample): Promise<{ ok: boolean; error?: string }> => {
      try {
        await markPaidMutation.mutateAsync(promise);
        return { ok: true };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to mark promise paid.';
        toast.error(message, { id: 'payment-promises-mark-paid-error' });
        return { ok: false, error: message };
      }
    },
    [markPaidMutation],
  );

  return {
    promisesList,
    memberCandidates: membersQuery.data ?? [],
    setPromisesList,
    markPromisePaid,
    createPromise: createMutation.mutateAsync,
    updatePromise: updateMutation.mutateAsync,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    error: query.error instanceof Error ? query.error.message : null,
    refetch: query.refetch,
  };
}
