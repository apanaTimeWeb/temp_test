'use client';
// RESPONSIBILITY: TanStack Query settlement mutations and idempotency intent keys for security deposits.

import { settleAdminSecurityDeposit } from '@/app/frontend_admin/admin_finance/finance_security_deposits/api/admin_finance_security_deposits.api';
import {
  ADMIN_FINANCE_SECURITY_DEPOSITS_QUERY_KEYS,
  type AdminFinanceSecurityDepositsQueryScope,
} from '@/app/frontend_admin/admin_finance/finance_security_deposits/api/admin_finance_security_deposits.query_keys';
import type { AdminFinanceSecurityDeposit } from '@/app/frontend_admin/admin_finance/finance_security_deposits/types/AdminFinanceSecurityDepositsTypes';
import { formatAdminFinanceSecurityDepositsCurrency } from '@/app/frontend_admin/admin_finance/finance_security_deposits/utils/formatAdminFinanceSecurityDepositsCurrency';
import { resolveAdminFinanceSecurityDepositsErrorMessage } from '@/app/frontend_admin/admin_finance/finance_security_deposits/utils/resolveAdminFinanceSecurityDepositsErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { toast } from '@/lib/toast';

function getCurrencyScale(currency?: string): number {
  const c = (currency ?? 'INR').trim().toUpperCase();
  if (['JPY', 'KRW', 'VND', 'CLP', 'IDR', 'ISK', 'PYG', 'UGX'].includes(c)) return 1;
  if (['BHD', 'JOD', 'KWD', 'OMR', 'TND'].includes(c)) return 1000;
  return 100;
}

function toLocalCalendarIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

interface SettleDepositVars {
  backendId: string;
  body: {
    status: 'HELD' | 'REFUNDED' | 'FORFEITED';
    deductionAmountMinor?: number;
    deductionDeltaMinor?: number;
    deductionReason?: string;
    refundedDate?: string;
    refundMode?: 'CASH' | 'UPI' | 'BANK' | 'BANK_TRANSFER';
    transactionRef?: string;
  };
  idempotencyKey: string;
  successMessage: string;
  onDone: () => void;
}

export function useAdminFinanceSecurityDepositsMutations(
  scope: AdminFinanceSecurityDepositsQueryScope,
  depositUuidMap: Readonly<Record<number, string>>,
) {
  const t = useTranslations('ADMIN_FINANCE_SECURITY_DEPOSITS');
  const queryClient = useQueryClient();
  const settleKeyRef = useRef<{ signature: string; key: string } | null>(null);

  const settleMutation = useMutation({
    mutationFn: ({ backendId, body, idempotencyKey }: SettleDepositVars) =>
      settleAdminSecurityDeposit(backendId, body, idempotencyKey),
    onSuccess: (_data, variables) => {
      settleKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_FINANCE_SECURITY_DEPOSITS_QUERY_KEYS.lists(scope) });
      void queryClient.invalidateQueries({ queryKey: ['admin_finance_refunds'] });
      void queryClient.invalidateQueries({ queryKey: ['admin_dashboard_overview'] });
      toast.success(variables.successMessage, { id: 'security-deposit-settle-success' });
      variables.onDone();
    },
    onError: (err) => {
      toast.error(
        resolveAdminFinanceSecurityDepositsErrorMessage(err, {
          network: t('ERROR_NETWORK'),
          timeout: t('ERROR_TIMEOUT'),
          generic: t('SETTLE_FAILED'),
        }),
        { id: 'security-deposit-settle-error' },
      );
    },
  });

  const getIntentKey = (signature: string): string => {
    if (settleKeyRef.current?.signature !== signature) {
      settleKeyRef.current = { signature, key: createIdempotencyKey() };
    }
    return settleKeyRef.current.key;
  };

  const confirmRefund = (target: AdminFinanceSecurityDeposit, refundMode: 'cash' | 'upi' | 'bank', onDone: () => void, transactionRef?: string) => {
    if (settleMutation.isPending) return;
    const backendId = depositUuidMap[target.id];
    if (!backendId) { toast.error(t('DEPOSIT_ID_MISSING'), { id: 'security-deposit-refund-error' }); return; }
    const netRefund = Math.max(0, target.depositAmount - (target.deductionAmount || 0));
    const formattedNet = formatAdminFinanceSecurityDepositsCurrency(netRefund, 0, target.currency ?? 'INR');
    const cleanRef = transactionRef?.trim();
    const apiMode = refundMode.toUpperCase() as 'CASH' | 'UPI' | 'BANK';
    const scale = getCurrencyScale(target.currency);
    const body: SettleDepositVars['body'] = {
      status: 'REFUNDED',
      deductionAmountMinor: Math.max(0, Math.round((target.deductionAmount || 0) * scale)),
      ...(target.deductionReason ? { deductionReason: target.deductionReason } : {}),
      refundedDate: toLocalCalendarIsoDate(),
      refundMode: apiMode,
      ...(cleanRef ? { transactionRef: cleanRef } : {}),
    };
    settleMutation.mutate({ backendId, body, idempotencyKey: getIntentKey(JSON.stringify({ op: 'REFUND', backendId, refundMode, body })), successMessage: t('REFUND_SUCCESS', { amount: formattedNet, name: target.studentName, mode: apiMode }), onDone });
  };

  const confirmDeduction = (
    target: AdminFinanceSecurityDeposit,
    amountStr: string,
    reasonStr: string,
    onDone: () => void,
  ) => {
    if (settleMutation.isPending) return;
    const amt = Number(amountStr) || 0;
    const scale = getCurrencyScale(target.currency);
    const deductionDeltaMinor = Math.round(amt * scale);
    if (!Number.isFinite(amt) || amt <= 0 || !Number.isSafeInteger(deductionDeltaMinor) || deductionDeltaMinor <= 0) {
      toast.error(t('DEDUCTION_INVALID'), { id: 'security-deposit-deduction-error' });
      return;
    }
    const remaining = Math.max(0, target.depositAmount - (target.deductionAmount || 0));
    if (amt > remaining) {
      toast.error(t('DEDUCTION_EXCEEDS'), { id: 'security-deposit-deduction-error' });
      return;
    }
    const backendId = depositUuidMap[target.id];
    if (!backendId) {
      toast.error(t('DEPOSIT_ID_MISSING'), { id: 'security-deposit-deduction-error' });
      return;
    }
    const reasonText = reasonStr.trim() || 'Penalty';
    const formattedAmt = formatAdminFinanceSecurityDepositsCurrency(amt, 0, target.currency ?? 'INR');
    const body: SettleDepositVars['body'] = {
      status: 'HELD',
      deductionDeltaMinor,
      deductionReason: reasonText,
    };
    settleMutation.mutate({
      backendId,
      body,
      idempotencyKey: getIntentKey(JSON.stringify({ op: 'DEDUCT_DELTA', backendId, body })),
      successMessage: t('DEDUCTION_SUCCESS', { amount: formattedAmt, name: target.studentName, reason: reasonText }),
      onDone,
    });
  };

  return { isMutating: settleMutation.isPending, confirmRefund, confirmDeduction };
}
