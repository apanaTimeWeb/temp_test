// DATA FLOW: SuperadminBillingTransactionsLedger -> useSuperadminBillingTransactionsData -> fetchBillingTransactionsLedger API.
'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { fetchBillingTransactionsLedger } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/api/superadmin_billing_transactions.api';
import { SUPERADMIN_BILLING_SAMPLE_TRANSACTIONS } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/mocks/SuperadminBillingTransactionsFixtures';
import type { SuperadminPaymentTransaction } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/types/SuperadminBillingTransactionsTypes';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';

export function useSuperadminBillingTransactionsData() {
  const isDemoMode = isFrontendDemoModeEnabled();
  const [transactions, setTransactions] = useState<SuperadminPaymentTransaction[]>(() =>
    isDemoMode ? SUPERADMIN_BILLING_SAMPLE_TRANSACTIONS : [],
  );

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchBillingTransactionsLedger()
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          toast.error(res.error || res.message || 'Failed to load transactions ledger', {
            id: 'superadmin:billing_transactions:txn-load-error',
          });
          return;
        }
        const payload = (res as { data?: { items?: unknown[] } })?.data;
        const items = Array.isArray(payload?.items) ? payload.items : extractSuperadminArray(res);
        if (items) {
          setTransactions(items as SuperadminPaymentTransaction[]);
        }
      })
      .catch((err) => {
        if (active) {
          toast.error(err instanceof Error ? err.message : 'Failed to load transactions ledger', {
            id: 'superadmin:billing_transactions:txn-load-error',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [isDemoMode]);

  return { transactions };
}
