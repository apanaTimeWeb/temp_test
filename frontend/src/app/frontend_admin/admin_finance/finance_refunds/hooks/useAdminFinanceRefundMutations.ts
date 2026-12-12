'use client';

import { ADMIN_FINANCE_REFUNDS_QUERY_KEYS } from '@/app/frontend_admin/admin_finance/finance_refunds/api/admin_finance_refunds.query_keys';
import { updateAdminFinanceRefundStatus } from '@/app/frontend_admin/admin_finance/finance_refunds/api/admin_finance_refunds_api';
import type { RefundDisbursementPayload } from '@/app/frontend_admin/admin_finance/finance_refunds/components/AdminFinanceRefundDisburseModal';
import type { AdminFinanceRefund } from '@/app/frontend_admin/admin_finance/finance_refunds/types/AdminFinanceRefundsComponentTypes';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';

interface UpdateRefundVars {
  idStr: string;
  payload: { status: 'APPROVED' | 'PROCESSED' | 'REJECTED'; rejectionReason?: string };
}

export function useAdminFinanceRefundMutations(isDemoMode: boolean) {
  const queryClient = useQueryClient();
  const [statusOverrides, setStatusOverrides] = useState<Record<string, AdminFinanceRefund['status']>>({});
  const [refundDetailsOverrides, setRefundDetailsOverrides] = useState<Record<string, Partial<AdminFinanceRefund>>>({});

  const statusMutation = useMutation({
    mutationFn: ({ idStr, payload }: UpdateRefundVars) => updateAdminFinanceRefundStatus(idStr, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ADMIN_FINANCE_REFUNDS_QUERY_KEYS.all });
    },
  });

  const handleApproveRefund = (refund: AdminFinanceRefund) => {
    const idStr = String(refund.id);
    if (isDemoMode) {
      setStatusOverrides((prev) => ({ ...prev, [idStr]: 'approved' }));
      toast.success(`Refund approved for ${refund.studentName}`, { id: 'refund-approve-success' });
      return;
    }
    statusMutation.mutate(
      { idStr, payload: { status: 'APPROVED' } },
      {
        onSuccess: () => {
          setStatusOverrides((prev) => ({ ...prev, [idStr]: 'approved' }));
          toast.success(`Refund approved for ${refund.studentName}`, { id: 'refund-approve-success' });
        },
        onError: (err) => {
          toast.error(err instanceof Error ? err.message : 'Failed to approve refund', { id: 'refund-approve-error' });
        },
      }
    );
  };

  const handleRejectRefund = (refund: AdminFinanceRefund) => {
    const idStr = String(refund.id);
    if (isDemoMode) {
      setStatusOverrides((prev) => ({ ...prev, [idStr]: 'rejected' }));
      toast.info(`Refund request rejected for ${refund.studentName}`, { id: 'refund-reject-info' });
      return;
    }
    statusMutation.mutate(
      { idStr, payload: { status: 'REJECTED', rejectionReason: 'Rejected by admin' } },
      {
        onSuccess: () => {
          setStatusOverrides((prev) => ({ ...prev, [idStr]: 'rejected' }));
          toast.info(`Refund request rejected for ${refund.studentName}`, { id: 'refund-reject-info' });
        },
        onError: (err) => {
          toast.error(err instanceof Error ? err.message : 'Failed to reject refund', { id: 'refund-reject-error' });
        },
      }
    );
  };

  const handleConfirmDisburse = (
    refundId: string | number,
    payload: RefundDisbursementPayload,
    onConfirmed?: () => void
  ) => {
    const idStr = String(refundId);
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
    if (isDemoMode) {
      applyDisbursed();
      return;
    }
    statusMutation.mutate(
      { idStr, payload: { status: 'PROCESSED' } },
      {
        onSuccess: () => {
          applyDisbursed();
          toast.success('Refund disbursement recorded.', { id: 'refund-disburse-success' });
        },
        onError: (err) => {
          toast.error(err instanceof Error ? err.message : 'Failed to disburse refund', { id: 'refund-disburse-error' });
        },
      }
    );
  };

  return { statusOverrides, refundDetailsOverrides, handleApproveRefund, handleRejectRefund, handleConfirmDisburse };
}
