'use client';
// DATA FLOW: Tenant scope -> TanStack Query v5 subscriptions list -> finance_subscriptions.api -> backend.

import {
  cancelManagerSubscription,
  fetchManagerSubscriptions,
  renewManagerSubscription,
  upgradeManagerSubscription,
} from '@/app/frontend_manager/manager_finance/finance_subscriptions/api/manager_finance_subscriptions.api';
import { MANAGER_FINANCE_SUBSCRIPTIONS_QUERY_KEYS } from '@/app/frontend_manager/manager_finance/finance_subscriptions/api/manager_finance_subscriptions.query_keys';
import type {
  ManagerFinanceSubscriptionsTenantScope,
  SubscriptionListRecord,
} from '@/app/frontend_manager/manager_finance/finance_subscriptions/types/ManagerFinanceSubscriptionsComponentTypes';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef, type SetStateAction } from 'react';
import { toast } from 'sonner';

export type { SubscriptionListRecord };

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

  const query = useQuery({
    queryKey: listKey,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: async (): Promise<SubscriptionListRecord[]> => {
      const res = await fetchManagerSubscriptions();
      if (!res.success) {
        const msg = res.message || tErrors('LOAD_FAILED');
        toast.error(msg, { id: 'subscriptions-load-error' });
        throw new Error(msg);
      }
      return parseSubscriptionsPayload(res.data);
    },
  });

  const renewMutation = useMutation({
    mutationFn: async (vars: {
      id: string;
      months: number;
      amountPaidMinor: number;
      discountMinor?: number;
      paymentMode: string;
      referenceNo?: string;
    }) => {
      if (!renewKeyRef.current || renewKeyRef.current.id !== vars.id) {
        renewKeyRef.current = { id: vars.id, key: createIdempotencyKey() };
      }
      const res = await renewManagerSubscription(
        vars.id,
        {
          months: vars.months,
          amountPaidMinor: vars.amountPaidMinor,
          discountMinor: vars.discountMinor,
          paymentMode: vars.paymentMode,
          referenceNo: vars.referenceNo,
        },
        renewKeyRef.current.key,
      );
      if (!res.success) throw new Error(res.message || 'Failed to renew subscription.');
      return res.data;
    },
    onSuccess: async () => {
      renewKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_FINANCE_SUBSCRIPTIONS_QUERY_KEYS.all(tenantScope) });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to renew subscription.', {
        id: 'subscriptions-renew-error',
      });
    },
  });

  const upgradeMutation = useMutation({
    mutationFn: async (vars: {
      id: string;
      newPlanName: string;
      newShiftName: string;
      netPayableMinor: number;
      paymentMode?: string;
    }) => {
      if (!upgradeKeyRef.current || upgradeKeyRef.current.id !== vars.id) {
        upgradeKeyRef.current = { id: vars.id, key: createIdempotencyKey() };
      }
      const res = await upgradeManagerSubscription(
        vars.id,
        {
          newPlanName: vars.newPlanName,
          newShiftName: vars.newShiftName,
          netPayableMinor: vars.netPayableMinor,
          paymentMode: vars.paymentMode,
        },
        upgradeKeyRef.current.key,
      );
      if (!res.success) throw new Error(res.message || 'Failed to upgrade subscription.');
      return res.data;
    },
    onSuccess: async () => {
      upgradeKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_FINANCE_SUBSCRIPTIONS_QUERY_KEYS.all(tenantScope) });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to upgrade subscription.', {
        id: 'subscriptions-upgrade-error',
      });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!cancelKeyRef.current || cancelKeyRef.current.id !== id) {
        cancelKeyRef.current = { id, key: createIdempotencyKey() };
      }
      const res = await cancelManagerSubscription(id, cancelKeyRef.current.key);
      if (!res.success) throw new Error(res.message || 'Failed to cancel subscription.');
      return res.data;
    },
    onSuccess: async () => {
      cancelKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_FINANCE_SUBSCRIPTIONS_QUERY_KEYS.all(tenantScope) });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to cancel subscription.', {
        id: 'subscriptions-cancel-error',
      });
    },
  });

  const setRows = useCallback(
    (updater: SetStateAction<SubscriptionListRecord[]>) => {
      queryClient.setQueryData<SubscriptionListRecord[]>(listKey, (prev = []) =>
        typeof updater === 'function' ? updater(prev) : updater,
      );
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
    error: query.error instanceof Error ? query.error.message : null,
    refetch: query.refetch,
  };
}
