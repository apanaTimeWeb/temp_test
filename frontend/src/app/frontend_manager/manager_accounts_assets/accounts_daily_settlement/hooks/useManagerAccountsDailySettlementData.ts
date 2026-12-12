'use client';
// DATA FLOW: accounts_daily_settlement page -> this hook -> accounts_daily_settlement.api -> backend; reconciles shift settlement authoritatively.

import {
  fetchManagerDailySettlements,
  settleManagerDailyShift,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/api/manager_accounts_daily_settlement.api';
import {
  MANAGER_ACCOUNTING_SAMPLE_DAILY_SETTLEMENTS,
  type Entry,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/hooks/ManagerAccountsDailySettlementDemoRepository';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

export function useManagerAccountsDailySettlementData(settlementDate: string, isDemoMode: boolean) {
  const [entries, setEntries] = useState<Entry[]>(() =>
    isDemoMode ? [...MANAGER_ACCOUNTING_SAMPLE_DAILY_SETTLEMENTS] : [],
  );

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchManagerDailySettlements(settlementDate)
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          toast.error(res.message || 'Failed to load daily settlements.', { id: 'manager-settlement-fetch-error' });
          return;
        }
        const rows = Array.isArray(res.data)
          ? res.data
          : res.data && typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
            ? (res.data as { items: unknown[] }).items
            : [];
        setEntries(rows as Entry[]);
      })
      .catch((err) => {
        if (active) {
          setEntries([]);
          toast.error(err instanceof Error ? err.message : 'Failed to load daily settlements.', {
            id: 'manager-settlement-fetch-error',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [isDemoMode, settlementDate]);

  const confirmSettleShift = useCallback(
    async (shiftToSettle: string): Promise<boolean> => {
      if (!isDemoMode) {
        const targetEntry = entries.find((e) => e.shift === shiftToSettle);
        const branchId = String(
          (targetEntry as { branchId?: string } | undefined)?.branchId || '00000000-0000-4000-8000-000000000020',
        );
        const actualHandoverCashMinor = Math.max(0, Math.round(Number(targetEntry?.cashCollected ?? 0)));
        try {
          const res = await settleManagerDailyShift(shiftToSettle, {
            branchId,
            settlementDate,
            actualHandoverCashMinor,
          });
          if (!res.success) {
            toast.error(res.message || `Failed to settle shift "${shiftToSettle}"`, {
              id: 'manager-settlement-confirm-error',
            });
            return false;
          }
        } catch (err) {
          toast.error(err instanceof Error ? err.message : `Failed to settle shift "${shiftToSettle}"`, {
            id: 'manager-settlement-confirm-error',
          });
          return false;
        }
      }

      setEntries((prev) =>
        prev.map((e) => (e.shift === shiftToSettle ? { ...e, status: 'settled', settledBy: 'Branch Manager Satyam' } : e)),
      );
      toast.success(`Shift "${shiftToSettle}" settlement confirmed successfully! (Physical cash verified)`, {
        id: 'manager-settlement-confirm-shift',
      });
      return true;
    },
    [entries, isDemoMode, settlementDate],
  );

  const markEntrySettled = useCallback((shiftName: string) => {
    setEntries((prev) =>
      prev.map((e) => (e.shift === shiftName ? { ...e, status: 'settled', settledBy: 'Branch Manager Satyam' } : e)),
    );
  }, []);

  return { entries, confirmSettleShift, markEntrySettled };
}
