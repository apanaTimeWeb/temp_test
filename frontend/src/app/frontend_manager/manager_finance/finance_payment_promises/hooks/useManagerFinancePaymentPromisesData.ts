'use client';

import {
  fetchManagerPaymentPromises,
  markManagerPaymentPromisePaid,
} from '@/app/frontend_manager/manager_finance/finance_payment_promises/api/manager_finance_payment_promises.api';
import { MANAGER_FINANCE_PAYMENT_PROMISE_SAMPLE_FIXTURES } from '@/app/frontend_manager/manager_finance/finance_payment_promises/hooks/ManagerFinancePaymentPromisesDemoRepository';
import type { ManagerFinancePaymentPromisesPaymentPromiseSample } from '@/app/frontend_manager/manager_finance/finance_payment_promises/types/ManagerFinancePaymentPromisesTypes';
import { createIdempotencyKey } from '@/lib/api';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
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

/** Manages live payment promise records, demo-vs-live separation, and mark-paid mutations. */
export function useManagerFinancePaymentPromisesData(todayDateStr: string) {
  const isDemoMode = isFrontendDemoModeEnabled();
  const [promisesList, setPromisesList] = useState<ManagerFinancePaymentPromisesPaymentPromiseSample[]>(() =>
    isDemoMode ? MANAGER_FINANCE_PAYMENT_PROMISE_SAMPLE_FIXTURES : [],
  );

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
    if (isDemoMode) return;
    let active = true;
    void loadPromises(() => active);
    return () => {
      active = false;
    };
  }, [isDemoMode, loadPromises]);

  const markPromisePaid = useCallback(
    async (promise: ManagerFinancePaymentPromisesPaymentPromiseSample): Promise<{ ok: boolean; error?: string }> => {
      if (!isDemoMode) {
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
      }
      setPromisesList((prev) =>
        prev.map((item) => (item.id === promise.id ? { ...item, status: 'fulfilled', fulfilledDate: todayDateStr, daysUntilDue: 0 } : item)),
      );
      if (!isDemoMode) {
        void loadPromises();
      }
      return { ok: true };
    },
    [isDemoMode, loadPromises, todayDateStr],
  );

  return {
    promisesList,
    setPromisesList,
    markPromisePaid,
  };
}
