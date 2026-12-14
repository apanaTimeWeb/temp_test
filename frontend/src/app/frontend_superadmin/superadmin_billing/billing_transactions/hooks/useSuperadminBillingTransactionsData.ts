// DATA FLOW: SuperadminBillingTransactionsLedger -> useSuperadminBillingTransactionsData -> fetchBillingTransactionsLedger API.
'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { fetchBillingTransactionsLedger } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/api/superadmin_billing_transactions.api';
import type { SuperadminPaymentTransaction } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/types/SuperadminBillingTransactionsTypes';

export function useSuperadminBillingTransactionsData() {
  const [transactions, setTransactions] = useState<SuperadminPaymentTransaction[]>([]);

  const loadTransactions = useCallback(async () => {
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
    if (items) {
      setTransactions(items as SuperadminPaymentTransaction[]);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void loadTransactions().catch((err) => {
      if (active) {
        toast.error(err instanceof Error ? err.message : 'Failed to load transactions ledger', {
          id: 'superadmin:billing_transactions:txn-load-error',
        });
      }
    });
    return () => {
      active = false;
    };
  }, [loadTransactions]);

  return { transactions, refetch: loadTransactions };
}
