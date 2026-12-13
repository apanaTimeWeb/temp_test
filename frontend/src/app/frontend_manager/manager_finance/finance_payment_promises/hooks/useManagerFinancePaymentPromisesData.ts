'use client';

import {
  fetchManagerPaymentPromises,
  markManagerPaymentPromisePaid,
} from '@/app/frontend_manager/manager_finance/finance_payment_promises/api/manager_finance_payment_promises.api';
import type { ManagerFinancePaymentPromisesPaymentPromiseSample } from '@/app/frontend_manager/manager_finance/finance_payment_promises/types/ManagerFinancePaymentPromisesTypes';
import { createIdempotencyKey } from '@/lib/api';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

function parsePromisesPayload(data: unknown): ManagerFinancePaymentPromisesPaymentPromiseSample[] {
  if (Array.isArray(data)) {
    return data as ManagerFinancePaymentPromisesPaymentPromiseSample[];
  }
  if (data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)) {
    return (data as { items: unknown[] }).items as ManagerFinancePaymentPromisesPaymentPromiseSample[];
  }
  return [];
}

/** Manages live payment promise records and mark-paid mutations. */
export function useManagerFinancePaymentPromisesData(todayDateStr: string) {
  const [promisesList, setPromisesList] = useState<ManagerFinancePaymentPromisesPaymentPromiseSample[]>([]);

  const loadPromises = useCallback(async (isActive?: () => boolean) => {
    try {
      const res = await fetchManagerPaymentPromises();
      if (isActive && !isActive()) return;
      if (!res.success) {
        toast.error(res.message || 'Failed to load payment promises', { id: 'payment-promises-load-error' });
        return;
      }
      setPromisesList(parsePromisesPayload(res.data));
    } catch (err) {
      if (isActive && !isActive()) return;
      setPromisesList([]);
      toast.error(err instanceof Error ? err.message : 'Failed to load payment promises', {
        id: 'payment-promises-load-error',
      });
    }
  }, []);

  useEffect(() => {
    let active = true;
    void loadPromises(() => active);
    return () => {
      active = false;
    };
  }, [loadPromises]);

  const markPromisePaid = useCallback(
    async (promise: ManagerFinancePaymentPromisesPaymentPromiseSample): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await markManagerPaymentPromisePaid(String(promise.id), createIdempotencyKey());
        if (!res.success) {
          const message = res.message || 'Failed to mark promise paid.';
          toast.error(message, { id: 'payment-promises-mark-paid-error' });
          return { ok: false, error: message };
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to mark promise paid.';
        toast.error(message, { id: 'payment-promises-mark-paid-error' });
        return { ok: false, error: message };
      }
      setPromisesList((prev) =>
        prev.map((item) => (item.id === promise.id ? { ...item, status: 'fulfilled', fulfilledDate: todayDateStr, daysUntilDue: 0 } : item)),
      );
      void loadPromises();
      return { ok: true };
    },
    [loadPromises, todayDateStr],
  );

  return {
    promisesList,
    setPromisesList,
    markPromisePaid,
  };
}
