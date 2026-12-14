'use client';
// DATA FLOW: Tenant scope + settlementDate -> TanStack Query v5 -> accounts_daily_settlement.api -> backend; reconciles shift settlement authoritatively.

import {
  fetchManagerDailySettlementKpis,
  fetchManagerDailySettlements,
  settleManagerDailyShift,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/api/manager_accounts_daily_settlement.api';
import { MANAGER_ACCOUNTS_DAILY_SETTLEMENT_QUERY_KEYS } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/api/manager_accounts_daily_settlement.query_keys';
import type { ManagerDailySettlementKpis } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/schemas/ManagerAccountsDailySettlementApiSchema';
import type { Entry } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/types/ManagerAccountsDailySettlementComponentTypes';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef } from 'react';
import { toast } from 'sonner';

export interface SettleShiftOptions {
  actualHandoverCashMinor?: number;
  managerName?: string;
  managerNotes?: string;
}

export function useManagerAccountsDailySettlementData(settlementDate: string, libraryId?: string) {
  const queryClient = useQueryClient();
  const settleKeyRef = useRef<{ shift: string; key: string } | null>(null);
  const listKey = MANAGER_ACCOUNTS_DAILY_SETTLEMENT_QUERY_KEYS.list(libraryId, settlementDate);
  const kpisKey = MANAGER_ACCOUNTS_DAILY_SETTLEMENT_QUERY_KEYS.kpis(libraryId, settlementDate);

  const query = useQuery({
    queryKey: listKey,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: async (): Promise<Entry[]> => {
      const res = await fetchManagerDailySettlements(settlementDate);
      if (!res.success) {
        const msg = res.message || 'Failed to load daily settlements.';
        toast.error(msg, { id: 'manager-settlement-fetch-error' });
        throw new Error(msg);
      }
      return res.data;
    },
  });

  const kpisQuery = useQuery({
    queryKey: kpisKey,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: async (): Promise<ManagerDailySettlementKpis> => {
      const res = await fetchManagerDailySettlementKpis(settlementDate);
      if (!res.success) {
        throw new Error(res.message || 'Failed to load daily settlement KPIs.');
      }
      return res.data;
    },
  });

  const entries = query.data ?? [];

  const settleMutation = useMutation({
    mutationFn: async (input: { shiftToSettle: string; options?: SettleShiftOptions }) => {
      const { shiftToSettle, options } = input;
      if (!settleKeyRef.current || settleKeyRef.current.shift !== shiftToSettle) {
        settleKeyRef.current = { shift: shiftToSettle, key: createIdempotencyKey() };
      }
      const targetEntry = entries.find((e) => e.shift === shiftToSettle);
      const branchId = targetEntry?.branchId ?? libraryId;
      const actualHandoverCashMinor =
        options?.actualHandoverCashMinor ??
        Math.max(0, Math.round(Number(targetEntry?.cashCollected ?? 0)));
      const res = await settleManagerDailyShift(
        shiftToSettle,
        {
          branchId,
          settlementDate: targetEntry?.settlementDate || settlementDate || new Date().toISOString().slice(0, 10),
          actualHandoverCashMinor,
          openingCashMinor: targetEntry?.openingBalance,
          managerName: options?.managerName,
          managerNotes: options?.managerNotes,
        },
        settleKeyRef.current.key,
      );
      if (!res.success) throw new Error(res.message || `Failed to settle shift "${shiftToSettle}"`);
      return res.data;
    },
    onSuccess: async (_data, vars) => {
      settleKeyRef.current = null;
      toast.success(`Shift "${vars.shiftToSettle}" settlement confirmed successfully! (Physical cash verified)`, {
        id: 'manager-settlement-confirm-shift',
      });
      await queryClient.invalidateQueries({ queryKey: MANAGER_ACCOUNTS_DAILY_SETTLEMENT_QUERY_KEYS.all });
    },
  });

  const confirmSettleShift = useCallback(
    async (shiftToSettle: string, options?: SettleShiftOptions): Promise<Entry | null> => {
      try {
        return await settleMutation.mutateAsync({ shiftToSettle, options });
      } catch (err) {
        toast.error(err instanceof Error ? err.message : `Failed to settle shift "${shiftToSettle}"`, {
          id: 'manager-settlement-confirm-error',
        });
        return null;
      }
    },
    [settleMutation],
  );

  const syncBalances = useCallback(async (): Promise<void> => {
    const [listRes, kpiRes] = await Promise.all([query.refetch(), kpisQuery.refetch()]);
    if (listRes.isError) {
      throw listRes.error;
    }
    if (kpiRes.isError) {
      throw kpiRes.error;
    }
  }, [query, kpisQuery]);

  const markEntrySettled = useCallback(
    (shiftName: string) => {
      void queryClient.invalidateQueries({ queryKey: MANAGER_ACCOUNTS_DAILY_SETTLEMENT_QUERY_KEYS.all });
      void shiftName;
    },
    [queryClient],
  );

  return {
    entries,
    kpis: kpisQuery.data ?? null,
    confirmSettleShift,
    syncBalances,
    markEntrySettled,
    isLoading: query.isLoading,
    isFetching: query.isFetching || kpisQuery.isFetching,
    isSettling: settleMutation.isPending,
    error: query.error instanceof Error ? query.error.message : null,
  };
}
