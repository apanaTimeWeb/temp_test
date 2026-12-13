// hooks/useAdminAccountsDailySettlementMutations.ts
'use client';
import {
  approveDailySettlement,
  flagSettlementDiscrepancy,
} from '@/app/frontend_admin/admin_accounts_assets/accounts_daily_settlement/api/admin_accounts_daily_settlement.api';
import type {
  ApproveSettlementPayload,
  DailySettlementRecord,
  FlagDiscrepancyPayload,
} from '@/app/frontend_admin/admin_accounts_assets/accounts_daily_settlement/types/AdminAccountsDailySettlementTypes';
import { createIdempotencyKey } from '@/lib/api';
import { useTranslations } from 'next-intl';
import { useCallback, useRef, useState } from 'react';
import { toast } from 'sonner';

export function useAdminAccountsDailySettlementMutations(
  onRecordUpdated: (id: string, updates: Partial<DailySettlementRecord>) => void
) {
  const t = useTranslations('ADMIN_ACCOUNTS_DAILY_SETTLEMENT');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const idempotencyKeysRef = useRef<Record<string, string>>({});

  const getKey = useCallback((intent: string) => {
    if (!idempotencyKeysRef.current[intent]) {
      idempotencyKeysRef.current[intent] = createIdempotencyKey();
    }
    return idempotencyKeysRef.current[intent];
  }, []);

  const clearKey = useCallback((intent: string) => {
    delete idempotencyKeysRef.current[intent];
  }, []);

  const handleApprove = useCallback(
    async (payload: ApproveSettlementPayload) => {
      const intent = `approve:${payload.settlementId}`;
      setIsSubmitting(true);
      try {
        const updated = await approveDailySettlement(payload, getKey(intent));
        clearKey(intent);
        onRecordUpdated(payload.settlementId, updated);
        toast.success(t('MODAL_APPROVE.SUCCESS_TOAST', { id: payload.settlementId }), {
          id: `settlement-approve-${payload.settlementId}`,
        });
        return true;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to approve settlement', {
          id: `settlement-approve-err-${payload.settlementId}`,
        });
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [clearKey, getKey, onRecordUpdated, t]
  );

  const handleFlagDiscrepancy = useCallback(
    async (payload: FlagDiscrepancyPayload) => {
      const intent = `flag:${payload.settlementId}`;
      setIsSubmitting(true);
      try {
        const updated = await flagSettlementDiscrepancy(payload, getKey(intent));
        clearKey(intent);
        onRecordUpdated(payload.settlementId, updated);
        toast.success(t('MODAL_FLAG.SUCCESS_TOAST', { id: payload.settlementId }), {
          id: `settlement-flag-${payload.settlementId}`,
        });
        return true;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to flag discrepancy', {
          id: `settlement-flag-err-${payload.settlementId}`,
        });
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [clearKey, getKey, onRecordUpdated, t]
  );

  return {
    isSubmitting,
    handleApprove,
    handleFlagDiscrepancy,
  };
}
