// DATA FLOW: User confirmation -> useMutation (idempotencyKey) -> API -> TanStack Query invalidateQueries
'use client';

import {
  approveDailySettlement,
  createDailySettlement,
  flagSettlementDiscrepancy,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/api/admin_accounts_daily_settlement.api';
import { adminAccountsDailySettlementKeys } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/api/admin_accounts_daily_settlement.query_keys';
import type {
  ApproveSettlementPayload,
  CreateDailySettlementPayload,
  FlagDiscrepancyPayload,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/types/AdminAccountsDailySettlementTypes';
import { createIdempotencyKey } from '@/lib/api';
import { resolveAdminAccountsDailySettlementErrorMessage } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/resolveAdminAccountsDailySettlementErrorMessage';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useRef } from 'react';
import { toast } from '@/lib/toast';

/** Mutations for approving or flagging daily cash settlements with UUIDv4 idempotency and authoritative cache invalidation. */
export function useAdminAccountsDailySettlementMutations() {
  const t = useTranslations('ADMIN_ACCOUNTS_DAILY_SETTLEMENT');
  const queryClient = useQueryClient();
  const idempotencyKeysRef = useRef<Record<string, string>>({});

  const getKey = useCallback((intent: string, payload: unknown) => {
    const fingerprint = `${intent}:${JSON.stringify(payload)}`;
    if (!idempotencyKeysRef.current[fingerprint]) {
      idempotencyKeysRef.current[fingerprint] = createIdempotencyKey();
    }
    return idempotencyKeysRef.current[fingerprint];
  }, []);

  const clearKey = useCallback((intent: string, payload: unknown) => {
    delete idempotencyKeysRef.current[`${intent}:${JSON.stringify(payload)}`];
  }, []);

  const approveMutation = useMutation({
    mutationFn: (payload: ApproveSettlementPayload) =>
      approveDailySettlement(payload, getKey(`approve:${payload.settlementId}`, payload)),
    onSuccess: async (_updated, payload) => {
      clearKey(`approve:${payload.settlementId}`, payload);
      await queryClient.invalidateQueries({ queryKey: adminAccountsDailySettlementKeys.all });
      toast.success(t('MODAL_APPROVE.SUCCESS_TOAST', { id: payload.settlementId }), {
        id: `settlement-approve-${payload.settlementId}`,
      });
    },
    onError: (err, payload) => {
      toast.error(
        resolveAdminAccountsDailySettlementErrorMessage(err, {
          network: t('ERROR_NETWORK'),
          timeout: t('ERROR_TIMEOUT'),
          generic: t('LOAD_ERROR'),
        }),
        { id: `settlement-approve-err-${payload.settlementId}` },
      );
    },
  });

  const flagMutation = useMutation({
    mutationFn: (payload: FlagDiscrepancyPayload) =>
      flagSettlementDiscrepancy(payload, getKey(`flag:${payload.settlementId}`, payload)),
    onSuccess: async (_updated, payload) => {
      clearKey(`flag:${payload.settlementId}`, payload);
      await queryClient.invalidateQueries({ queryKey: adminAccountsDailySettlementKeys.all });
      toast.success(t('MODAL_FLAG.SUCCESS_TOAST', { id: payload.settlementId }), {
        id: `settlement-flag-${payload.settlementId}`,
      });
    },
    onError: (err, payload) => {
      toast.error(
        resolveAdminAccountsDailySettlementErrorMessage(err, {
          network: t('ERROR_NETWORK'),
          timeout: t('ERROR_TIMEOUT'),
          generic: t('LOAD_ERROR'),
        }),
        { id: `settlement-flag-err-${payload.settlementId}` },
      );
    },
  });

  const handleApprove = useCallback(
    async (payload: ApproveSettlementPayload): Promise<boolean> => {
      if (approveMutation.isPending || flagMutation.isPending) return false;
      try {
        await approveMutation.mutateAsync(payload);
        return true;
      } catch {
        return false;
      }
    },
    [approveMutation, flagMutation.isPending],
  );

  const handleFlagDiscrepancy = useCallback(
    async (payload: FlagDiscrepancyPayload): Promise<boolean> => {
      if (approveMutation.isPending || flagMutation.isPending) return false;
      try {
        await flagMutation.mutateAsync(payload);
        return true;
      } catch {
        return false;
      }
    },
    [approveMutation.isPending, flagMutation],
  );

  const createMutation = useMutation({
    mutationFn: (payload: CreateDailySettlementPayload) =>
      createDailySettlement(payload, getKey('create', payload)),
    onSuccess: async (_created, payload) => {
      clearKey('create', payload);
      await queryClient.invalidateQueries({ queryKey: adminAccountsDailySettlementKeys.all });
      toast.success(t('MODAL_CREATE.SUCCESS_TOAST'), { id: 'settlement-create-success' });
    },
    onError: (err) => {
      toast.error(
        resolveAdminAccountsDailySettlementErrorMessage(err, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic: t('LOAD_ERROR') }),
        { id: 'settlement-create-err' },
      );
    },
  });

  const handleCreate = useCallback(async (payload: CreateDailySettlementPayload): Promise<boolean> => {
    if (approveMutation.isPending || flagMutation.isPending || createMutation.isPending) return false;
    try { await createMutation.mutateAsync(payload); return true; } catch { return false; }
  }, [approveMutation.isPending, flagMutation.isPending, createMutation]);

  return {
    isSubmitting: approveMutation.isPending || flagMutation.isPending || createMutation.isPending,
    handleCreate,
    handleApprove,
    handleFlagDiscrepancy,
  };
}
