'use client';
// DATA FLOW: AdminFinanceSecurityDepositsPage -> useAdminFinanceSecurityDepositsData -> admin_finance_security_deposits.api -> backend.

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useMemo, useRef } from 'react';
import { toast } from 'sonner';
import {
  fetchAdminSecurityDeposits,
  settleAdminSecurityDeposit,
  type FetchAdminSecurityDepositsParams,
} from '@/app/frontend_admin/admin_finance/finance_security_deposits/api/admin_finance_security_deposits.api';
import { ADMIN_FINANCE_SECURITY_DEPOSITS_QUERY_KEYS } from '@/app/frontend_admin/admin_finance/finance_security_deposits/api/admin_finance_security_deposits.query_keys';
import type { AdminFinanceSecurityDeposit } from '@/app/frontend_admin/admin_finance/finance_security_deposits/types/AdminFinanceSecurityDepositsTypes';
import { mapDepositRow } from '@/app/frontend_admin/admin_finance/finance_security_deposits/utils/adminFinanceSecurityDepositsMapper';
import { formatAdminFinanceSecurityDepositsCurrency } from '@/app/frontend_admin/admin_finance/finance_security_deposits/utils/formatAdminFinanceSecurityDepositsCurrency';
import { createIdempotencyKey } from '@/lib/api';

function toLocalCalendarIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

interface SettleDepositVars {
  backendId: string;
  body: { status: 'HELD' | 'REFUNDED' | 'FORFEITED'; deductionAmountMinor: number; deductionReason?: string; refundedDate?: string };
  idempotencyKey: string;
  successMessage: string;
  onDone: () => void;
}

export function useAdminFinanceSecurityDepositsData(
  selectedBranchId: string | undefined,
  selectedBranchName: string | undefined,
  filters?: Omit<FetchAdminSecurityDepositsParams, 'branchId'>,
) {
  const t = useTranslations('ADMIN_FINANCE_SECURITY_DEPOSITS');
  const queryClient = useQueryClient();
  const settleKeyRef = useRef<{ signature: string; key: string } | null>(null);
  const scope = useMemo(() => ({ branchId: selectedBranchId ?? 'all' }), [selectedBranchId]);

  const depositsQuery = useQuery({
    queryKey: ADMIN_FINANCE_SECURITY_DEPOSITS_QUERY_KEYS.list(scope, {
      dateFrom: filters?.dateFrom,
      dateTo: filters?.dateTo,
      status: filters?.status,
      search: filters?.search,
    }),
    queryFn: () =>
      fetchAdminSecurityDeposits({
        branchId: selectedBranchId,
        dateFrom: filters?.dateFrom,
        dateTo: filters?.dateTo,
        status: filters?.status,
        search: filters?.search,
        limit: filters?.limit ?? 100,
      }),
    placeholderData: keepPreviousData,
  });

  const { depositsList, depositUuidMap } = useMemo(() => {
    const rows = depositsQuery.data ?? [];
    const uuidMap: Record<number, string> = {};
    const mapped = rows.map((raw, idx) =>
      mapDepositRow(raw as Record<string, unknown>, idx, selectedBranchName, uuidMap),
    );
    return { depositsList: mapped, depositUuidMap: uuidMap };
  }, [depositsQuery.data, selectedBranchName]);

  const settleMutation = useMutation({
    mutationFn: ({ backendId, body, idempotencyKey }: SettleDepositVars) =>
      settleAdminSecurityDeposit(backendId, body, idempotencyKey),
    onSuccess: (_data, variables) => {
      settleKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_FINANCE_SECURITY_DEPOSITS_QUERY_KEYS.lists(scope) });
      toast.success(variables.successMessage, { id: 'security-deposit-settle-success' });
      variables.onDone();
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : t('SETTLE_FAILED'), { id: 'security-deposit-settle-error' });
    },
  });

  const getIntentKey = (signature: string): string => {
    if (settleKeyRef.current?.signature !== signature) settleKeyRef.current = { signature, key: createIdempotencyKey() };
    return settleKeyRef.current.key;
  };

  const confirmRefund = (target: AdminFinanceSecurityDeposit, refundMode: 'cash' | 'upi' | 'bank', onDone: () => void) => {
    const backendId = depositUuidMap[target.id];
    if (!backendId) { toast.error(t('DEPOSIT_ID_MISSING'), { id: 'security-deposit-refund-error' }); return; }
    const netRefund = Math.max(0, target.depositAmount - (target.deductionAmount || 0));
    const formattedNet = formatAdminFinanceSecurityDepositsCurrency(netRefund, 0, target.currency ?? 'INR');
    settleMutation.mutate({
      backendId,
      body: {
        status: 'REFUNDED',
        deductionAmountMinor: Math.max(0, Math.round((target.deductionAmount || 0) * 100)),
        ...(target.deductionReason ? { deductionReason: target.deductionReason } : {}),
        refundedDate: toLocalCalendarIsoDate(),
      },
      idempotencyKey: getIntentKey(`REFUND:${backendId}:${refundMode}`),
      successMessage: t('REFUND_SUCCESS', { amount: formattedNet, name: target.studentName, mode: refundMode.toUpperCase() }),
      onDone,
    });
  };

  const confirmDeduction = (target: AdminFinanceSecurityDeposit, amountStr: string, reasonStr: string, onDone: () => void) => {
    const amt = Number(amountStr) || 0;
    if (!Number.isFinite(amt) || amt <= 0) {
      toast.error(t('DEDUCTION_INVALID'), { id: 'security-deposit-deduction-error' });
      return;
    }
    const newDeductionTotal = (target.deductionAmount || 0) + amt;
    if (newDeductionTotal > target.depositAmount) {
      toast.error(t('DEDUCTION_EXCEEDS'), { id: 'security-deposit-deduction-error' });
      return;
    }
    const backendId = depositUuidMap[target.id];
    if (!backendId) { toast.error(t('DEPOSIT_ID_MISSING'), { id: 'security-deposit-deduction-error' }); return; }
    const reasonText = reasonStr.trim() || 'Penalty';
    const nextStatus: 'HELD' | 'FORFEITED' = newDeductionTotal >= target.depositAmount ? 'FORFEITED' : 'HELD';
    const formattedAmt = formatAdminFinanceSecurityDepositsCurrency(amt, 0, target.currency ?? 'INR');
    const successMessage = t('DEDUCTION_SUCCESS', { amount: formattedAmt, name: target.studentName, reason: reasonText });
    settleMutation.mutate({
      backendId,
      body: {
        status: nextStatus,
        deductionAmountMinor: Math.max(0, Math.round(newDeductionTotal * 100)),
        deductionReason: reasonText,
      },
      idempotencyKey: getIntentKey(`${nextStatus}:${backendId}:${newDeductionTotal}:${reasonText}`),
      successMessage,
      onDone,
    });
  };

  return {
    depositsList,
    isLoading: depositsQuery.isPending,
    isError: depositsQuery.isError,
    isMutating: settleMutation.isPending,
    refetch: depositsQuery.refetch,
    confirmRefund,
    confirmDeduction,
  };
}
