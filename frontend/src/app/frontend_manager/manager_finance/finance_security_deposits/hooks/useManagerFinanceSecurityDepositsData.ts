'use client';

import {
  deductManagerSecurityDeposit,
  fetchManagerSecurityDeposits,
  refundManagerSecurityDeposit,
} from '@/app/frontend_manager/manager_finance/finance_security_deposits/api/manager_finance_security_deposits.api';
import {
  MANAGER_FINANCE_SAMPLE_DEPOSITS,
  type ManagerFinanceSecurityDepositsSampleDeposit,
} from '@/app/frontend_manager/manager_finance/finance_security_deposits/hooks/ManagerFinanceSecurityDepositsDemoRepository';
import { createIdempotencyKey } from '@/lib/api';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

function parseDepositsPayload(data: unknown): ManagerFinanceSecurityDepositsSampleDeposit[] {
  if (Array.isArray(data)) {
    return data as ManagerFinanceSecurityDepositsSampleDeposit[];
  }
  if (data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)) {
    return (data as { items: unknown[] }).items as ManagerFinanceSecurityDepositsSampleDeposit[];
  }
  return [];
}

/** Manages live security deposit records, demo-vs-live separation, and refund/deduction mutations. */
export function useManagerFinanceSecurityDepositsData() {
  const isDemoMode = isFrontendDemoModeEnabled();
  const [depositsList, setDepositsList] = useState<ManagerFinanceSecurityDepositsSampleDeposit[]>(() =>
    isDemoMode ? MANAGER_FINANCE_SAMPLE_DEPOSITS : [],
  );

  const loadDeposits = useCallback(async (isActive?: () => boolean) => {
    try {
      const res = await fetchManagerSecurityDeposits();
      if (isActive && !isActive()) return;
      if (!res.success) {
        toast.error(res.message || 'Failed to load security deposits', { id: 'security-deposits-load-error' });
        return;
      }
      setDepositsList(parseDepositsPayload(res.data));
    } catch (err) {
      if (isActive && !isActive()) return;
      setDepositsList([]);
      toast.error(err instanceof Error ? err.message : 'Failed to load security deposits', {
        id: 'security-deposits-load-error',
      });
    }
  }, []);

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void loadDeposits(() => active);
    return () => {
      active = false;
    };
  }, [isDemoMode, loadDeposits]);

  const refundDeposit = useCallback(
    async (
      target: ManagerFinanceSecurityDepositsSampleDeposit,
      paymentMode: string,
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!isDemoMode) {
        try {
          const res = await refundManagerSecurityDeposit(String(target.id), paymentMode, createIdempotencyKey());
          if (!res.success) {
            const msg = res.message || 'Failed to refund deposit.';
            toast.error(msg, { id: 'security-deposits-refund-error' });
            return { ok: false, error: msg };
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Failed to refund deposit.';
          toast.error(msg, { id: 'security-deposits-refund-error' });
          return { ok: false, error: msg };
        }
      }
      setDepositsList((prev) =>
        prev.map((item) =>
          item.id === target.id ? { ...item, status: 'refunded', refundedDate: new Date().toISOString().slice(0, 10) } : item,
        ),
      );
      if (!isDemoMode) void loadDeposits();
      return { ok: true };
    },
    [isDemoMode, loadDeposits],
  );

  const deductDeposit = useCallback(
    async (
      target: ManagerFinanceSecurityDepositsSampleDeposit,
      amountMajor: number,
      reasonText: string,
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!isDemoMode) {
        try {
          const res = await deductManagerSecurityDeposit(
            String(target.id),
            Math.max(1, Math.round(amountMajor * 100)),
            reasonText,
            createIdempotencyKey(),
          );
          if (!res.success) {
            const msg = res.message || 'Failed to record deduction.';
            toast.error(msg, { id: 'security-deposits-deduct-error' });
            return { ok: false, error: msg };
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Failed to record deduction.';
          toast.error(msg, { id: 'security-deposits-deduct-error' });
          return { ok: false, error: msg };
        }
      }
      setDepositsList((prev) =>
        prev.map((item) =>
          item.id === target.id
            ? { ...item, deductionAmount: (item.deductionAmount || 0) + amountMajor, deductionReason: reasonText }
            : item,
        ),
      );
      if (!isDemoMode) void loadDeposits();
      return { ok: true };
    },
    [isDemoMode, loadDeposits],
  );

  return {
    depositsList,
    refundDeposit,
    deductDeposit,
  };
}
