// components/SuperadminUsageQuotaRequestsRejectModal.tsx
// RESPONSIBILITY: Modal for denying quota expansion requests with required explanation.
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { X, XCircle, AlertCircle, Loader2 } from 'lucide-react';
import type { QuotaUpgradeRequestRecord } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/types/SuperadminUsageQuotaRequestsTypes';
import {
  RejectQuotaRequestSchema,
  type RejectQuotaRequestFormValues,
} from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/schemas/SuperadminUsageQuotaRequestsSchemas';
import { useSuperadminUsageQuotaRequestsMutations } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/hooks/useSuperadminUsageQuotaRequestsMutations';

interface SuperadminUsageQuotaRequestsRejectModalProps {
  request: QuotaUpgradeRequestRecord | null;
  isOpen: boolean;
  onClose: () => void;
}

export function SuperadminUsageQuotaRequestsRejectModal({
  request,
  isOpen,
  onClose,
}: SuperadminUsageQuotaRequestsRejectModalProps) {
  const { rejectRequest, isRejecting } = useSuperadminUsageQuotaRequestsMutations();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<RejectQuotaRequestFormValues>({
    resolver: zodResolver(RejectQuotaRequestSchema),
    values: request
      ? {
          requestId: request.id,
          rejectionReason: '',
        }
      : undefined,
  });

  if (!isOpen || !request) return null;

  const onSubmit = async (data: RejectQuotaRequestFormValues) => {
    try {
      setFormError(null);
      await rejectRequest(data);
      reset();
      onClose();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Rejection failed. Please retry.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reject-quota-modal-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-md motion-safe:animate-in fade-in motion-safe:duration-200"
    >
      <div className="w-full max-w-md rounded-2xl border border-danger-border bg-overlay p-6 shadow-dialog space-y-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-danger-bg text-danger-text border border-danger-border shadow-xs">
              <XCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h3 id="reject-quota-modal-title" className="text-sm font-bold text-text-primary">Reject Quota Request</h3>
              <p className="text-xs text-text-secondary">{request.libraryName}</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close reject modal"
            onClick={onClose}
            className="rounded-xl p-1.5 text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Request Context */}
        <div className="rounded-xl border border-border bg-surface p-3 text-xs space-y-1.5">
          <div className="flex justify-between">
            <span className="text-text-secondary">Resource:</span>
            <span className="font-bold text-text-primary">{request.resourceType}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-secondary">Requested:</span>
            <span className="text-danger-text font-semibold">
              {request.requestedLimit} {request.unit}
            </span>
          </div>
        </div>

        {/* Error Alert */}
        {formError && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-danger-bg border border-danger-border text-danger-text text-xs">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* Rejection Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
          <input type="hidden" {...register('requestId')} />

          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">
              Reason for Denial <span className="text-danger-text">*</span>
            </label>
            <textarea maxLength={1000}
              rows={3}
              {...register('rejectionReason')}
              placeholder="e.g. Please upgrade to Enterprise Plan instead of standalone branch addon..."
              className="w-full rounded-xl border border-border bg-input p-2.5 text-xs text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-1 focus:ring-focus-ring"
            />
            {errors.rejectionReason && (
              <p className="mt-1 text-xs text-danger-text">{errors.rejectionReason.message}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isRejecting}
              className="px-4 py-2 rounded-xl border border-border text-xs text-text-secondary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isRejecting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-danger-bg border border-danger-border hover:bg-surface-hover text-danger-text text-xs font-bold motion-safe:transition-all shadow-md cursor-pointer disabled:opacity-50 motion-safe:active:scale-95"
            >
              {isRejecting ? <Loader2 className="h-3.5 w-3.5 motion-safe:animate-spin" /> : <XCircle className="h-3.5 w-3.5" />}
              Confirm Rejection
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}