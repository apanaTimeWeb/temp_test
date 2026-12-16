// DATA FLOW: SuperadminBillingTransactionsLedger -> useSuperadminBillingTransactionsData -> fetchBillingTransactionsLedger API.
'use client';

import { useCallback, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { fetchBillingTransactionsLedger } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/api/superadmin_billing_transactions.api';
import { SUPERADMIN_BILLING_TRANSACTIONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/api/superadmin_billing_transactions.query_keys';
import type { SuperadminPaymentTransaction } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/types/SuperadminBillingTransactionsTypes';

export function useSuperadminBillingTransactionsData() {
  const query = useQuery({
    queryKey: SUPERADMIN_BILLING_TRANSACTIONS_QUERY_KEYS.list(),
    queryFn: async () => {
      const res = await fetchBillingTransactionsLedger();
      if (res && typeof res === 'object' && 'success' in res && res.success === false) {
        throw new Error(res.error || res.message || 'Failed to load transactions ledger');
      }
      const envelopeData = (res as {
        data?: { items?: unknown[]; projection?: { items?: unknown[] } };
      })?.data;
      const items = Array.isArray(envelopeData?.projection?.items)
        ? envelopeData.projection.items
        : Array.isArray(envelopeData?.items)
          ? envelopeData.items
          : extractSuperadminArray(res);
      return Array.isArray(items) ? (items as SuperadminPaymentTransaction[]) : [];
    },
  });

  // Intentionally notify only when query.error transitions to a new error.
  useEffect(() => {
    if (query.error) {
      toast.error(
        query.error instanceof Error ? query.error.message : 'Failed to load transactions ledger',
        { id: 'superadmin:billing_transactions:txn-load-error' },
      );
    }
  }, [query.error]);

  const refetch = useCallback(async () => {
    const result = await query.refetch();
    if (result.error) {
      throw result.error;
    }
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
