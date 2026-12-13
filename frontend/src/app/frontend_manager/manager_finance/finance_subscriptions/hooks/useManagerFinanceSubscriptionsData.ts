'use client';

import { fetchManagerSubscriptions } from '@/app/frontend_manager/manager_finance/finance_subscriptions/api/manager_finance_subscriptions.api';
import type { SubscriptionListRecord } from '@/app/frontend_manager/manager_finance/finance_subscriptions/types/ManagerFinanceSubscriptionsComponentTypes';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

export type { SubscriptionListRecord };

function parseSubscriptionsPayload(data: unknown): SubscriptionListRecord[] {
  if (Array.isArray(data)) {
    return data as SubscriptionListRecord[];
  }
  if (data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)) {
    return (data as { items: unknown[] }).items as SubscriptionListRecord[];
  }
  return [];
}

/** Manages live subscriptions list fetching. */
export function useManagerFinanceSubscriptionsData() {
  const [rows, setRows] = useState<SubscriptionListRecord[]>([]);

  useEffect(() => {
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
  }, []);

  return {
    rows,
    setRows,
  };
}
