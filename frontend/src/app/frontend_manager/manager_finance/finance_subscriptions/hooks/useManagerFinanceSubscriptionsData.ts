'use client';

import { fetchManagerSubscriptions } from '@/app/frontend_manager/manager_finance/finance_subscriptions/api/manager_finance_subscriptions.api';
import { MANAGER_FINANCE_SAMPLE_SUBSCRIPTIONS } from '@/app/frontend_manager/manager_finance/finance_subscriptions/hooks/ManagerFinanceSubscriptionsDemoRepository';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

export type SubscriptionListRecord = (typeof MANAGER_FINANCE_SAMPLE_SUBSCRIPTIONS)[number];

function parseSubscriptionsPayload(data: unknown): SubscriptionListRecord[] {
  if (Array.isArray(data)) {
    return data as SubscriptionListRecord[];
  }
  if (data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)) {
    return (data as { items: unknown[] }).items as SubscriptionListRecord[];
  }
  return [];
}

/** Manages live subscriptions list fetching and demo-vs-live data separation. */
export function useManagerFinanceSubscriptionsData() {
  const isDemoMode = isFrontendDemoModeEnabled();
  const [rows, setRows] = useState<SubscriptionListRecord[]>(() =>
    isDemoMode ? MANAGER_FINANCE_SAMPLE_SUBSCRIPTIONS : [],
  );

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchManagerSubscriptions()
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          toast.error(res.message || 'Failed to load subscriptions', { id: 'subscriptions-load-error' });
          return;
        }
        setRows(parseSubscriptionsPayload(res.data));
      })
      .catch((err) => {
        if (!active) return;
        setRows([]);
        toast.error(err instanceof Error ? err.message : 'Failed to load subscriptions', {
          id: 'subscriptions-load-error',
        });
      });
    return () => {
      active = false;
    };
  }, [isDemoMode]);

  return {
    rows,
    setRows,
  };
}
