'use client';
// DATA FLOW: AdminFinanceRefundsPage -> useAdminFinanceRefundMutations -> admin_finance_refunds_api -> backend.

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { ADMIN_FINANCE_REFUNDS_QUERY_KEYS } from '@/app/frontend_admin/admin_finance/finance_refunds/api/admin_finance_refunds.query_keys';
import { updateAdminFinanceRefundStatus } from '@/app/frontend_admin/admin_finance/finance_refunds/api/admin_finance_refunds_api';
import type { RefundDisbursementPayload } from '@/app/frontend_admin/admin_finance/finance_refunds/components/AdminFinanceRefundDisburseModal';
import type { AdminFinanceRefund } from '@/app/frontend_admin/admin_finance/finance_refunds/types/AdminFinanceRefundsComponentTypes';
import { createIdempotencyKey } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';

interface UpdateRefundVars {
  idStr: string;
  payload: { status: 'APPROVED' | 'PROCESSED' | 'REJECTED'; rejectionReason?: string; paymentMethod?: string };
  idempotencyKey: string;
}

export function useAdminFinanceRefundMutations() {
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

  const statusMutation = useMutation({
    mutationFn: ({ idStr, payload, idempotencyKey }: UpdateRefundVars) =>
      updateAdminFinanceRefundStatus(idStr, payload, idempotencyKey),
    onSuccess: () => {
      intentKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_FINANCE_REFUNDS_QUERY_KEYS.all });
    },
  });

  const handleApproveRefund = (refund: AdminFinanceRefund) => {
    const idStr = String(refund.id);
    const idempotencyKey = getIntentKey(`APPROVE:${idStr}`);
    statusMutation.mutate(
      { idStr, payload: { status: 'APPROVED' }, idempotencyKey },
      {
        onSuccess: () => {
          setStatusOverrides((prev) => ({ ...prev, [idStr]: 'approved' }));
          toast.success(`Refund approved for ${refund.studentName}`, { id: 'refund-approve-success' });
        },
        onError: (err) => {
          toast.error(err instanceof ApiResponseError ? err.message : 'Failed to approve refund', { id: 'refund-approve-error' });
        },
      },
    );
  };

  const handleRejectRefund = (refund: AdminFinanceRefund) => {
    const idStr = String(refund.id);
    const idempotencyKey = getIntentKey(`REJECT:${idStr}`);
    statusMutation.mutate(
      { idStr, payload: { status: 'REJECTED', rejectionReason: 'Rejected by admin' }, idempotencyKey },
      {
        onSuccess: () => {
          setStatusOverrides((prev) => ({ ...prev, [idStr]: 'rejected' }));
          toast.info(`Refund request rejected for ${refund.studentName}`, { id: 'refund-reject-info' });
        },
        onError: (err) => {
          toast.error(err instanceof ApiResponseError ? err.message : 'Failed to reject refund', { id: 'refund-reject-error' });
        },
      },
    );
  };

  const handleConfirmDisburse = (
    refundId: string | number,
    payload: RefundDisbursementPayload,
    onConfirmed?: () => void,
  ) => {
    const idStr = String(refundId);
    const idempotencyKey = getIntentKey(`DISBURSE:${idStr}:${payload.transactionUtr ?? ''}`);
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
      { idStr, payload: { status: 'PROCESSED', paymentMethod: payload.paymentMethod }, idempotencyKey },
      {
        onSuccess: () => {
          applyDisbursed();
          toast.success('Refund disbursement recorded.', { id: 'refund-disburse-success' });
        },
        onError: (err) => {
          toast.error(err instanceof ApiResponseError ? err.message : 'Failed to disburse refund', { id: 'refund-disburse-error' });
        },
      },
    );
  };

  return { statusOverrides, refundDetailsOverrides, handleApproveRefund, handleRejectRefund, handleConfirmDisburse };
}
