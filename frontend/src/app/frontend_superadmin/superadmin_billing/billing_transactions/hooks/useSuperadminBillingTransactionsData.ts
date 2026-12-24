// DATA FLOW: SuperadminBillingTransactionsLedger -> useSuperadminBillingTransactionsData -> fetchBillingTransactionsLedger API.
'use client';

import { useCallback, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { getCurrentUser } from '@/lib/auth';
import {
  fetchBillingTransactionsLedger,
  type BillingTransactionsFilterParams,
} from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/api/superadmin_billing_transactions.api';
import {
  SUPERADMIN_BILLING_TRANSACTIONS_QUERY_KEYS,
  type BillingTransactionsQueryScope,
} from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/api/superadmin_billing_transactions.query_keys';
import { extractBillingTransactionsArray } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/utils/SuperadminBillingTransactionsEnvelope';
import { BillingTransactionsRequestError } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/utils/SuperadminBillingTransactionsError';
import type { SuperadminPaymentTransaction } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/types/SuperadminBillingTransactionsTypes';

function readSessionScope(): BillingTransactionsQueryScope {
  const user = getCurrentUser('superadmin');
  return {
    userId: typeof user?.userId === 'string' ? user.userId : typeof user?.id === 'string' ? user.id : undefined,
    tenantId: typeof user?.tenantId === 'string' ? user.tenantId : undefined,
    branchId: typeof user?.branchId === 'string' ? user.branchId : null,
  };
}

export function useSuperadminBillingTransactionsData(filters?: BillingTransactionsFilterParams) {
  const tCopy = useTranslations('SUPERADMIN_BILLING_TRANSACTIONS');
  const scope = useMemo(() => readSessionScope(), []);
  const stableFilters = useMemo<BillingTransactionsFilterParams>(
    () => ({
      ...(filters?.status ? { status: filters.status } : {}),
      ...(filters?.gateway ? { gateway: filters.gateway } : {}),
      ...(filters?.method ? { method: filters.method } : {}),
    }),
    [filters?.status, filters?.gateway, filters?.method],
  );

  const query = useQuery({
    queryKey: SUPERADMIN_BILLING_TRANSACTIONS_QUERY_KEYS.scopedList(scope, stableFilters),
    queryFn: async () => {
      const hasFilters = Boolean(stableFilters.status || stableFilters.gateway || stableFilters.method);
      const res = hasFilters
        ? await fetchBillingTransactionsLedger(stableFilters)
        : await fetchBillingTransactionsLedger();
      if (res && typeof res === 'object' && 'success' in res && res.success === false) {
        const failure = res as { statusCode?: number; errorCode?: string };
        throw new BillingTransactionsRequestError(
          'Failed to load transactions ledger',
          failure.statusCode,
          failure.errorCode,
        );
      }
      return extractBillingTransactionsArray(res) as SuperadminPaymentTransaction[];
    },
  });

  useEffect(() => {
    if (query.error) {
      toast.error(tCopy('TOAST_LOAD_ERROR'),
        { id: 'superadmin:billing_transactions:txn-load-error' },
      );
    }
  }, [query.error, tCopy]);

  const refetch = useCallback(async () => {
    const result = await query.refetch();
    if (result.error) throw result.error;
  }, [query]);

  const transactions = useMemo(() => query.data ?? [], [query.data]);

  return {
    transactions,
    isLoading: query.isPending,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch,
  };
}
