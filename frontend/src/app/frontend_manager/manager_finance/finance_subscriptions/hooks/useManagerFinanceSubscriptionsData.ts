'use client';
// DATA FLOW: Tenant scope -> TanStack Query v5 subscriptions list -> finance_subscriptions.api -> backend.

import { cancelManagerSubscription, fetchManagerSubscriptions, renewManagerSubscription, upgradeManagerSubscription } from '@/app/frontend_manager/manager_finance/finance_subscriptions/api/manager_finance_subscriptions.api';
import { MANAGER_FINANCE_SUBSCRIPTIONS_QUERY_KEYS } from '@/app/frontend_manager/manager_finance/finance_subscriptions/api/manager_finance_subscriptions.query_keys';
import type { ManagerFinanceSubscriptionsTenantScope, SubscriptionListRecord } from '@/app/frontend_manager/manager_finance/finance_subscriptions/types/ManagerFinanceSubscriptionsComponentTypes';
import { createIdempotencyKey } from '@/lib/api';
import { logger } from '@/lib/logger';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef, type SetStateAction } from 'react';
import { toast } from 'sonner';

export type { SubscriptionListRecord };

type SubErrorCode = 'LOAD_FAILED' | 'RENEW_FAILED' | 'UPGRADE_FAILED' | 'CANCEL_FAILED';

class SubscriptionRequestError extends Error {
  constructor(public readonly code: SubErrorCode) { super(code); this.name = 'SubscriptionRequestError'; }
}

function parseSubscriptionsPayload(data: unknown): SubscriptionListRecord[] {
  if (Array.isArray(data)) return data as SubscriptionListRecord[];
  if (data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)) {
    return (data as { items: unknown[] }).items as SubscriptionListRecord[];
  }
  return [];
}

/** Manages live subscriptions list fetching and lifecycle mutations via TanStack Query v5. */
export function useManagerFinanceSubscriptionsData(scope: ManagerFinanceSubscriptionsTenantScope = {}) {
  const tErrors = useTranslations('manager.manager_subscriptions.errors');
  const queryClient = useQueryClient();
  const renewKeyRef = useRef<{ id: string; key: string } | null>(null);
  const upgradeKeyRef = useRef<{ id: string; key: string } | null>(null);
  const cancelKeyRef = useRef<{ id: string; key: string } | null>(null);

  const tenantScope = useMemo(
    () => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }),
    [scope.tenantId, scope.branchId, scope.userId],
  );
  const listKey = MANAGER_FINANCE_SUBSCRIPTIONS_QUERY_KEYS.list(tenantScope);
  const invalidateAll = () => queryClient.invalidateQueries({ queryKey: MANAGER_FINANCE_SUBSCRIPTIONS_QUERY_KEYS.all(tenantScope) });
  const fail = (tag: string, code: SubErrorCode, res: { statusCode: number; errorCode: string; requestId: string }): SubscriptionRequestError => {
    logger.warn(tag, { statusCode: res.statusCode, errorCode: res.errorCode, requestId: res.requestId });
    return new SubscriptionRequestError(code);
  };

  const query = useQuery({
    queryKey: listKey,
    staleTime: 30_000,
    queryFn: async (): Promise<SubscriptionListRecord[]> => {
      const res = await fetchManagerSubscriptions();
      if (!res.success) {
        toast.error(tErrors('LOAD_FAILED'), { id: 'subscriptions-load-error' });
        throw fail('manager_subscriptions.list_failed', 'LOAD_FAILED', res);
      }
      return parseSubscriptionsPayload(res.data);
    },
  });

  const renewMutation = useMutation({
    mutationFn: async (v: { id: string; months: number; amountPaidMinor: number; discountMinor?: number; paymentMode: string; referenceNo?: string }) => {
      if (!renewKeyRef.current || renewKeyRef.current.id !== v.id) renewKeyRef.current = { id: v.id, key: createIdempotencyKey() };
      const res = await renewManagerSubscription(v.id, { months: v.months, amountPaidMinor: v.amountPaidMinor, discountMinor: v.discountMinor, paymentMode: v.paymentMode, referenceNo: v.referenceNo }, renewKeyRef.current.key);
      if (!res.success) throw fail('manager_subscriptions.renew_failed', 'RENEW_FAILED', res);
      return res.data;
    },
    onSuccess: async () => { renewKeyRef.current = null; await invalidateAll(); },
    onError: () => { toast.error(tErrors('RENEW_FAILED'), { id: 'subscriptions-renew-error' }); },
  });

  const upgradeMutation = useMutation({
    mutationFn: async (v: { id: string; newPlanName: string; newShiftName: string; netPayableMinor: number; paymentMode?: string }) => {
      if (!upgradeKeyRef.current || upgradeKeyRef.current.id !== v.id) upgradeKeyRef.current = { id: v.id, key: createIdempotencyKey() };
      const res = await upgradeManagerSubscription(v.id, { newPlanName: v.newPlanName, newShiftName: v.newShiftName, netPayableMinor: v.netPayableMinor, paymentMode: v.paymentMode }, upgradeKeyRef.current.key);
      if (!res.success) throw fail('manager_subscriptions.upgrade_failed', 'UPGRADE_FAILED', res);
      return res.data;
    },
    onSuccess: async () => { upgradeKeyRef.current = null; await invalidateAll(); },
    onError: () => { toast.error(tErrors('UPGRADE_FAILED'), { id: 'subscriptions-upgrade-error' }); },
  });

  const cancelMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!cancelKeyRef.current || cancelKeyRef.current.id !== id) cancelKeyRef.current = { id, key: createIdempotencyKey() };
      const res = await cancelManagerSubscription(id, cancelKeyRef.current.key);
      if (!res.success) throw fail('manager_subscriptions.cancel_failed', 'CANCEL_FAILED', res);
      return res.data;
    },
    onSuccess: async () => { cancelKeyRef.current = null; await invalidateAll(); },
    onError: () => { toast.error(tErrors('CANCEL_FAILED'), { id: 'subscriptions-cancel-error' }); },
  });

  const setRows = useCallback(
    (updater: SetStateAction<SubscriptionListRecord[]>) => {
      queryClient.setQueryData<SubscriptionListRecord[]>(listKey, (prev = []) => (typeof updater === 'function' ? updater(prev) : updater));
    },
    [listKey, queryClient],
  );

  return {
    rows: query.data ?? [],
    setRows,
    renewSubscription: renewMutation.mutateAsync,
    upgradeSubscription: upgradeMutation.mutateAsync,
    cancelSubscription: cancelMutation.mutateAsync,
    isLoading: query.isLoading,
    isRenewing: renewMutation.isPending,
    isUpgrading: upgradeMutation.isPending,
    isCancelling: cancelMutation.isPending,
    isError: query.isError,
    error: query.error ? tErrors('LOAD_FAILED') : null,
    refetch: query.refetch,
  };
}
