'use client';
// DATA FLOW: AdminFinanceSecurityDepositsPage -> useAdminFinanceSecurityDepositsData -> admin_finance_security_deposits.api -> backend.

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  fetchAdminSecurityDeposits,
  settleAdminSecurityDeposit,
} from '@/app/frontend_admin/admin_finance/finance_security_deposits/api/admin_finance_security_deposits.api';
import { ADMIN_FINANCE_SECURITY_DEPOSITS_QUERY_KEYS } from '@/app/frontend_admin/admin_finance/finance_security_deposits/api/admin_finance_security_deposits.query_keys';
import type {
  AdminFinanceSecurityDeposit,
  SecurityDepositStatus,
} from '@/app/frontend_admin/admin_finance/finance_security_deposits/types/AdminFinanceSecurityDepositsTypes';
import { createIdempotencyKey } from '@/lib/api';
import { displayValue } from '@/lib/display_value';

function mapDepositRow(
  r: Record<string, unknown>,
  idx: number,
  selectedBranchName: string | undefined,
  uuidMap: Record<number, string>,
): AdminFinanceSecurityDeposit {
  const numericId = typeof r.id === 'number' ? r.id : idx + 1;
  uuidMap[numericId] = String(r.id ?? numericId);
  const st = String(r.status ?? 'held').trim().toUpperCase();
  const status: SecurityDepositStatus =
    st === 'REFUNDED' || st === 'SETTLED' ? 'refunded' : st === 'FORFEITED' ? 'forfeited' : 'held';
  const rawName = r.memberName ?? r.studentName;
  const rawCode = r.memberCode ?? r.smartId;
  const rawBranch = r.branchName ?? r.branch ?? selectedBranchName;
  return {
    id: numericId,
    studentName: displayValue(typeof rawName === 'string' ? rawName : rawName != null ? String(rawName) : null),
    smartId: displayValue(typeof rawCode === 'string' ? rawCode : rawCode != null ? String(rawCode) : null),
    depositAmount: r.amountMinor !== undefined ? Math.round(Number(r.amountMinor) / 100) : Number(r.depositAmount ?? 0),
    collectedBy: displayValue(typeof r.collectedBy === 'string' ? r.collectedBy : null),
    collectedDate: String(r.collectedDate ?? r.createdAt ?? '').slice(0, 10),
    deductionAmount: r.deductedMinor !== undefined ? Math.round(Number(r.deductedMinor) / 100) : Number(r.deductionAmount ?? 0),
    deductionReason: r.deductionReason ? String(r.deductionReason) : undefined,
    status,
    refundedDate: r.refundedDate ? String(r.refundedDate).slice(0, 10) : undefined,
    seat: r.seatNumber ? String(r.seatNumber) : r.seat ? String(r.seat) : undefined,
    phone: r.phone ? String(r.phone) : undefined,
    branch: displayValue(typeof rawBranch === 'string' ? rawBranch : null),
  };
}

export function useAdminFinanceSecurityDepositsData(
  selectedBranchId: string | undefined,
  selectedBranchName: string | undefined,
) {
  const t = useTranslations('ADMIN_FINANCE_SECURITY_DEPOSITS');
  const queryClient = useQueryClient();
  const [localDeductions, setLocalDeductions] = useState<
    Record<number, { deductionAmount: number; deductionReason: string }>
  >({});
  const settleKeyRef = useRef<{ signature: string; key: string } | null>(null);

  const scope = useMemo(
    () => ({ branchId: selectedBranchId ?? 'all' }),
    [selectedBranchId],
  );

  const depositsQuery = useQuery({
    queryKey: ADMIN_FINANCE_SECURITY_DEPOSITS_QUERY_KEYS.list(scope),
    queryFn: () => fetchAdminSecurityDeposits(selectedBranchId),
    placeholderData: keepPreviousData,
  });

  const { depositsList, depositUuidMap } = useMemo(() => {
    const rows = depositsQuery.data ?? [];
    const uuidMap: Record<number, string> = {};
    const mapped = rows.map((raw, idx) => {
      const base = mapDepositRow(raw as Record<string, unknown>, idx, selectedBranchName, uuidMap);
      const localOverride = localDeductions[base.id];
      return localOverride ? { ...base, ...localOverride } : base;
    });
    return { depositsList: mapped, depositUuidMap: uuidMap };
  }, [depositsQuery.data, selectedBranchName, localDeductions]);

  const settleMutation = useMutation({
    mutationFn: ({
      backendId,
      body,
      idempotencyKey,
    }: {
      backendId: string;
      body: {
        status: 'REFUNDED' | 'FORFEITED';
        deductionAmountMinor: number;
        deductionReason?: string;
        refundedDate?: string;
      };
      idempotencyKey: string;
      successMessage: string;
      onDone: () => void;
    }) => settleAdminSecurityDeposit(backendId, body, idempotencyKey),
    onSuccess: (_data, variables) => {
      settleKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_FINANCE_SECURITY_DEPOSITS_QUERY_KEYS.lists(scope) });
      toast.success(variables.successMessage, { id: 'security-deposit-settle-success' });
      variables.onDone();
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : t('SETTLE_FAILED'), {
        id: 'security-deposit-settle-error',
      });
    },
  });

  const getIntentKey = (signature: string): string => {
    if (settleKeyRef.current?.signature !== signature) {
      settleKeyRef.current = { signature, key: createIdempotencyKey() };
    }
    return settleKeyRef.current.key;
  };

  const confirmRefund = (
    target: AdminFinanceSecurityDeposit,
    refundMode: 'cash' | 'upi' | 'bank',
    onDone: () => void,
  ) => {
    const backendId = depositUuidMap[target.id];
    if (!backendId) {
      toast.error(t('DEPOSIT_ID_MISSING'), { id: 'security-deposit-refund-error' });
      return;
    }
    const netRefund = Math.max(0, target.depositAmount - (target.deductionAmount || 0));
    const today = new Date().toISOString().slice(0, 10);
    const idempotencyKey = getIntentKey(`REFUND:${backendId}:${refundMode}`);

    settleMutation.mutate({
      backendId,
      body: {
        status: 'REFUNDED',
        deductionAmountMinor: Math.max(0, Math.round((target.deductionAmount || 0) * 100)),
        ...(target.deductionReason ? { deductionReason: target.deductionReason } : {}),
        refundedDate: today,
      },
      idempotencyKey,
      successMessage: t('REFUND_SUCCESS', {
        amount: netRefund.toLocaleString('en-IN'),
        name: target.studentName,
        mode: refundMode.toUpperCase(),
      }),
      onDone,
    });
  };

  const confirmDeduction = (
    target: AdminFinanceSecurityDeposit,
    amountStr: string,
    reasonStr: string,
    onDone: () => void,
  ) => {
    const amt = Number(amountStr) || 0;
    const newDeductionTotal = (target.deductionAmount || 0) + amt;
    const reasonText = reasonStr.trim() || 'Penalty';

    if (newDeductionTotal >= target.depositAmount) {
      const backendId = depositUuidMap[target.id];
      if (!backendId) {
        toast.error(t('DEPOSIT_ID_MISSING'), { id: 'security-deposit-deduction-error' });
        return;
      }
      const idempotencyKey = getIntentKey(`FORFEIT:${backendId}:${newDeductionTotal}:${reasonText}`);
      settleMutation.mutate({
        backendId,
        body: {
          status: 'FORFEITED',
          deductionAmountMinor: Math.max(0, Math.round(newDeductionTotal * 100)),
          deductionReason: reasonText,
        },
        idempotencyKey,
        successMessage: t('DEDUCTION_SUCCESS', {
          amount: amt.toLocaleString('en-IN'),
          name: target.studentName,
          reason: reasonText,
        }),
        onDone,
      });
      return;
    }

    setLocalDeductions((prev) => ({
      ...prev,
      [target.id]: { deductionAmount: newDeductionTotal, deductionReason: reasonText },
    }));
    toast.success(
      t('DEDUCTION_SUCCESS', {
        amount: amt.toLocaleString('en-IN'),
        name: target.studentName,
        reason: reasonText,
      }),
      { id: 'security-deposit-deduction-applied' },
    );
    onDone();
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
