'use client';
// DATA FLOW: AdminFinanceRefundsPage -> useAdminFinanceRefundMutations -> admin_finance_refunds_api -> backend.

import { ADMIN_FINANCE_REFUNDS_QUERY_KEYS } from '@/app/frontend_admin/admin_finance/finance_refunds/api/admin_finance_refunds.query_keys';
import { updateAdminFinanceRefundStatus } from '@/app/frontend_admin/admin_finance/finance_refunds/api/admin_finance_refunds_api';
import type { RefundDisbursementPayload } from '@/app/frontend_admin/admin_finance/finance_refunds/components/AdminFinanceRefundDisburseModal';
import type { AdminFinanceRefund } from '@/app/frontend_admin/admin_finance/finance_refunds/types/AdminFinanceRefundsComponentTypes';
import { resolveAdminFinanceRefundsErrorMessage } from '@/app/frontend_admin/admin_finance/finance_refunds/utils/resolveAdminFinanceRefundsErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { toast } from '@/lib/toast';

interface UpdateRefundVars {
  idStr: string;
  payload: { status: 'APPROVED' | 'PROCESSED' | 'REJECTED'; rejectionReason?: string; paymentMethod?: string; transactionUtr?: string; beneficiaryAccount?: string; receiptNumber?: string; notes?: string };
  idempotencyKey: string;
}

export function useAdminFinanceRefundMutations() {
  const t = useTranslations('ADMIN_FINANCE_LEDGER_PAGES');
  const queryClient = useQueryClient();
  const [statusOverrides, setStatusOverrides] = useState<Record<string, AdminFinanceRefund['status']>>({});
  const [refundDetailsOverrides, setRefundDetailsOverrides] = useState<Record<string, Partial<AdminFinanceRefund>>>({});
  const intentKeyRef = useRef<{ signature: string; key: string } | null>(null);

  const getIntentKey = (signature: string): string => {
    if (intentKeyRef.current?.signature !== signature) {
      intentKeyRef.current = { signature, key: createIdempotencyKey() };
    }
    return intentKeyRef.current.key;
  };

  const resolveError = (err: unknown, fallback: string) =>
    resolveAdminFinanceRefundsErrorMessage(err, { network: t('REFUND_ERROR_NETWORK'), timeout: t('REFUND_ERROR_TIMEOUT'), generic: fallback });

  const statusMutation = useMutation({
    mutationFn: ({ idStr, payload, idempotencyKey }: UpdateRefundVars) =>
      updateAdminFinanceRefundStatus(idStr, payload, idempotencyKey),
    onSuccess: () => {
      intentKeyRef.current = null;
      void Promise.all([
        queryClient.invalidateQueries({ queryKey: ADMIN_FINANCE_REFUNDS_QUERY_KEYS.all }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'finance', 'payments'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'finance', 'security_deposits'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'accounting'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'members'] }),
        queryClient.invalidateQueries({ queryKey: ['manager', 'accounting', 'daily_settlement'] }),
      ]);
    },
  });

  const handleApproveRefund = (refund: AdminFinanceRefund) => {
    if (statusMutation.isPending) return;
    const idStr = String(refund.id);
    const idempotencyKey = getIntentKey(`APPROVE:${idStr}`);
    statusMutation.mutate(
      { idStr, payload: { status: 'APPROVED' }, idempotencyKey },
      {
        onSuccess: () => {
          setStatusOverrides((prev) => ({ ...prev, [idStr]: 'approved' }));
          toast.success(t('REFUND_APPROVE_SUCCESS', { name: refund.studentName }), { id: 'refund-approve-success' });
        },
        onError: (err) => {
          toast.error(resolveError(err, t('REFUND_APPROVE_ERROR')), { id: 'refund-approve-error' });
        },
      },
    );
  };

  const handleRejectRefund = (refund: AdminFinanceRefund) => {
    if (statusMutation.isPending) return;
    const idStr = String(refund.id);
    const idempotencyKey = getIntentKey(`REJECT:${idStr}`);
    statusMutation.mutate(
      { idStr, payload: { status: 'REJECTED', rejectionReason: 'Rejected by admin' }, idempotencyKey },
      {
        onSuccess: () => {
          setStatusOverrides((prev) => ({ ...prev, [idStr]: 'rejected' }));
          toast.info(t('REFUND_REJECT_SUCCESS', { name: refund.studentName }), { id: 'refund-reject-info' });
        },
        onError: (err) => {
          toast.error(resolveError(err, t('REFUND_REJECT_ERROR')), { id: 'refund-reject-error' });
        },
      },
    );
  };

  const handleConfirmDisburse = (
    refundId: string | number,
    payload: RefundDisbursementPayload,
    onConfirmed?: () => void,
  ) => {
    if (statusMutation.isPending) return;
    const idStr = String(refundId);
    const idempotencyKey = getIntentKey(JSON.stringify({ op: 'DISBURSE', idStr, paymentMethod: payload.paymentMethod, transactionUtr: payload.transactionUtr ?? '', beneficiaryAccount: payload.beneficiaryAccount ?? '', receiptNumber: payload.receiptNumber ?? '', notes: payload.notes ?? '' }));
    const applyDisbursed = () => {
      setStatusOverrides((prev) => ({ ...prev, [idStr]: 'processed' }));
      setRefundDetailsOverrides((prev) => ({
        ...prev,
        [idStr]: {
          status: 'processed',
          paymentMethod: payload.paymentMethod,
          transactionUtr: payload.transactionUtr,
          beneficiaryAccount: payload.beneficiaryAccount,
          receiptNumber: payload.receiptNumber,
          disbursedAt: payload.disbursedAt,
        },
      }));
      onConfirmed?.();
    };
    statusMutation.mutate(
      {
        idStr,
        payload: {
          status: 'PROCESSED',
          paymentMethod: payload.paymentMethod,
          ...(payload.transactionUtr?.trim() ? { transactionUtr: payload.transactionUtr.trim() } : {}),
          ...(payload.beneficiaryAccount?.trim() ? { beneficiaryAccount: payload.beneficiaryAccount.trim() } : {}),
          ...(payload.receiptNumber?.trim() ? { receiptNumber: payload.receiptNumber.trim() } : {}),
          ...(payload.notes?.trim() ? { notes: payload.notes.trim() } : {}),
        },
        idempotencyKey,
      },
      {
        onSuccess: () => {
          applyDisbursed();
          toast.success(t('REFUND_DISBURSE_SUCCESS'), { id: 'refund-disburse-success' });
        },
        onError: (err) => {
          toast.error(resolveError(err, t('REFUND_DISBURSE_ERROR')), { id: 'refund-disburse-error' });
        },
      },
    );
  };

  return {
    statusOverrides,
    refundDetailsOverrides,
    isMutating: statusMutation.isPending,
    handleApproveRefund,
    handleRejectRefund,
    handleConfirmDisburse,
  };
}
