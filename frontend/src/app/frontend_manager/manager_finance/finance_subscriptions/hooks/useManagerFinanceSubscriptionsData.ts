'use client';
// DATA FLOW: Tenant scope -> TanStack Query v5 subscriptions list -> finance_subscriptions.api -> backend.

import { fetchManagerSubscriptions } from '@/app/frontend_manager/manager_finance/finance_subscriptions/api/manager_finance_subscriptions.api';
import { MANAGER_FINANCE_SUBSCRIPTIONS_QUERY_KEYS } from '@/app/frontend_manager/manager_finance/finance_subscriptions/api/manager_finance_subscriptions.query_keys';
import type {
  ManagerFinanceSubscriptionsTenantScope,
  SubscriptionListRecord,
} from '@/app/frontend_manager/manager_finance/finance_subscriptions/types/ManagerFinanceSubscriptionsComponentTypes';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, type SetStateAction } from 'react';
import { toast } from 'sonner';

export type { SubscriptionListRecord };

function parseSubscriptionsPayload(data: unknown): SubscriptionListRecord[] {
  if (Array.isArray(data)) return data as SubscriptionListRecord[];
  if (data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)) {
    return (data as { items: unknown[] }).items as SubscriptionListRecord[];
  }
  return [];
}

/** Manages live subscriptions list fetching via TanStack Query v5. */
export function useManagerFinanceSubscriptionsData(scope: ManagerFinanceSubscriptionsTenantScope = {}) {
  const tErrors = useTranslations('manager.manager_subscriptions.errors');
  const queryClient = useQueryClient();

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
    isLoading: query.isPending,
    isError: query.isError,
    refetch: query.refetch,
  };
}
