'use client';
// DATA FLOW: User settle/export intent -> idempotent mutation hook -> backend API -> TanStack Query invalidation + deduplicated toast.

import {
  exportManagerDailySettlementsReport,
  settleManagerDailyShift,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/api/manager_accounts_daily_settlement.api';
import { MANAGER_ACCOUNTS_DAILY_SETTLEMENT_QUERY_KEYS } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/api/manager_accounts_daily_settlement.query_keys';
import { SETTLEMENT_MAX_QUERY_LIMIT } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/constants/ManagerAccountsDailySettlementConstants';
import type {
  Entry,
  ManagerDailySettlementQueryScope,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/types/ManagerAccountsDailySettlementComponentTypes';
import { downloadServerSettlementCsv } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/utils/ManagerAccountsDailySettlementExport';
import { resolveSettlementErrorMessage } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/utils/ManagerAccountsDailySettlementHelpers';
import { createIdempotencyKey } from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useRef } from 'react';
import { toast } from 'sonner';

export interface SettleShiftOptions {
  actualHandoverCashMinor?: number;
  managerName?: string;
  managerNotes?: string;
  bankReferenceNumber?: string;
}

/**
 * @description Owns idempotent shift settlement and server CSV export mutations.
 * @dependencies Requires QueryClientProvider and NextIntlClientProvider.
 * @edge-case Reuses UUIDv4 Idempotency-Key across retries of the same shift; clears after success only.
 */
export function useManagerAccountsDailySettlementMutations(
  scope: ManagerDailySettlementQueryScope,
  settlementDate: string,
  entries: Entry[],
) {
  const tUi = useTranslations('manager.manager_daily_settlement.ui');
  const tErrors = useTranslations('manager.manager_daily_settlement.errors');
  const queryClient = useQueryClient();
  const settleKeyRef = useRef<{ shift: string; key: string } | null>(null);

  const settleMutation = useMutation({
    mutationFn: async (input: { shiftToSettle: string; options?: SettleShiftOptions }) => {
      const { shiftToSettle, options } = input;
      if (!settleKeyRef.current || settleKeyRef.current.shift !== shiftToSettle) {
        settleKeyRef.current = { shift: shiftToSettle, key: createIdempotencyKey() };
      }
      const targetEntry = entries.find((e) => e.shift === shiftToSettle);
      const branchId = targetEntry?.branchId ?? scope.branchId ?? undefined;
      const expectedCash = Math.max(
        0,
        Math.round(Number(targetEntry?.closingBalance ?? targetEntry?.cashCollected ?? 0)),
      );
      const res = await settleManagerDailyShift(
        shiftToSettle,
        {
          branchId,
          settlementDate: targetEntry?.settlementDate || settlementDate || new Date().toISOString().slice(0, 10),
          actualHandoverCashMinor: options?.actualHandoverCashMinor ?? expectedCash,
          openingCashMinor: targetEntry?.openingBalance,
          managerName: options?.managerName,
          managerNotes: options?.managerNotes,
          bankReferenceNumber: options?.bankReferenceNumber,
        },
        settleKeyRef.current.key,
      );
      if (!res.success) {
        throw new Error(resolveSettlementErrorMessage(res.errorCode, res.statusCode, res.message, tErrors, 'SETTLE_FAILED'));
      }
      return res;
    },
    onSuccess: async (_res, vars) => {
      settleKeyRef.current = null;
      toast.success(tUi('toast_shift_settled', { shift: vars.shiftToSettle }), {
        id: `manager-settlement-confirm-${vars.shiftToSettle}`,
      });
      await queryClient.invalidateQueries({ queryKey: MANAGER_ACCOUNTS_DAILY_SETTLEMENT_QUERY_KEYS.scopedAll(scope) });
    },
  });

  const exportMutation = useMutation({
    mutationFn: async () => {
      const res = await exportManagerDailySettlementsReport({
        date: settlementDate || undefined,
        branchId: scope.branchId ?? undefined,
        limit: SETTLEMENT_MAX_QUERY_LIMIT,
      });
      if (!res.success) {
        throw new Error(resolveSettlementErrorMessage(res.errorCode, res.statusCode, res.message, tErrors, 'EXPORT_FAILED'));
      }
      return res.data;
    },
    onSuccess: (data) => {
      downloadServerSettlementCsv(data.filename, data.csv);
      toast.success(tUi('toast_export_success'), { id: 'manager-settlement-export-csv' });
    },
    onError: () => {
      toast.error(tErrors('EXPORT_FAILED'), { id: 'manager-settlement-export-error' });
    },
  });

  const confirmSettleShift = useCallback(
    async (shiftToSettle: string, options?: SettleShiftOptions): Promise<Entry | null> => {
      try {
        const res = await settleMutation.mutateAsync({ shiftToSettle, options });
        return res.data;
      } catch {
        toast.error(tErrors('SETTLE_FAILED'), {
          id: `manager-settlement-confirm-error-${shiftToSettle}`,
        });
        return null;
      }
    },
    [settleMutation, tErrors],
  );

  const exportServerCsv = useCallback(async (): Promise<void> => {
    try {
      await exportMutation.mutateAsync();
    } catch {
      // Error toast emitted by exportMutation.onError
    }
  }, [exportMutation]);

  return {
    confirmSettleShift,
    exportServerCsv,
    isSettling: settleMutation.isPending,
    isExporting: exportMutation.isPending,
  };
}
