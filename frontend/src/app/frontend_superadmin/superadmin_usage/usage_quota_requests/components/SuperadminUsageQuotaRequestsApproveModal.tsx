// components/SuperadminUsageQuotaRequestsApproveModal.tsx
// RESPONSIBILITY: Modal for reviewing and approving library quota expansion requests (e.g. 4th branch).
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { X, CheckCircle2, ShieldCheck, AlertCircle, Loader2 } from 'lucide-react';
import type { QuotaUpgradeRequestRecord } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/types/SuperadminUsageQuotaRequestsTypes';
import {
  ApproveQuotaRequestSchema,
  type ApproveQuotaRequestFormValues,
} from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/schemas/SuperadminUsageQuotaRequestsSchemas';
import { useSuperadminUsageQuotaRequestsMutations } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/hooks/useSuperadminUsageQuotaRequestsMutations';

interface SuperadminUsageQuotaRequestsApproveModalProps {
  request: QuotaUpgradeRequestRecord | null;
  isOpen: boolean;
  onClose: () => void;
}

export function SuperadminUsageQuotaRequestsApproveModal({
  request,
  isOpen,
  onClose,
}: SuperadminUsageQuotaRequestsApproveModalProps) {
  const { approveRequest, isApproving } = useSuperadminUsageQuotaRequestsMutations();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<ApproveQuotaRequestFormValues>({
    resolver: zodResolver(ApproveQuotaRequestSchema),
    values: request
      ? {
          requestId: request.id,
          approvedLimit: request.requestedLimit,
          addonFeeMonthlyInr: request.addonFeeMonthlyInr ?? 0,
          reviewNotes: `Approved ${request.resourceType} expansion to ${request.requestedLimit} ${request.unit} for ${request.libraryName}.`,
        }
      : undefined,
  });

  if (!isOpen || !request) return null;

  const onSubmit = async (data: ApproveQuotaRequestFormValues) => {
    try {
      setFormError(null);
      await approveRequest(data);
      reset();
      onClose();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Approval failed. Please retry.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="approve-quota-modal-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-md motion-safe:animate-in fade-in motion-safe:duration-200"
    >
      <div className="w-full max-w-lg rounded-2xl border border-success bg-overlay p-6 shadow-dialog space-y-5 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-success-bg text-success-text border border-success shadow-xs">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h3 id="approve-quota-modal-title" className="text-sm font-bold text-text-primary">Approve Resource Quota Expansion</h3>
              <p className="text-xs text-text-secondary">{request.libraryName}</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close approve modal"
            onClick={onClose}
            className="rounded-xl p-1.5 text-text-secondary hover:text-text-primary hover:bg-surface motion-safe:transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Request Context Card */}
        <div className="rounded-xl border border-border bg-surface p-3.5 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-text-secondary">Current Plan Tier:</span>
            <span className="font-semibold text-text-primary">{request.planName}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-text-secondary">Resource Requested:</span>
            <span className="font-bold text-primary-text">
              {request.resourceType} ({request.currentUsage} / {request.currentLimit} used)
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-border pt-2">
            <span className="text-text-secondary">Requested Allocation:</span>
            <span className="font-bold text-success-text text-sm">
              {request.requestedLimit} {request.unit} (+{request.requestedLimit - request.currentLimit})
            </span>
          </div>
          <div className="border-t border-border pt-2 text-text-primary">
            <span className="font-bold text-text-secondary">Justification:</span>
            <p className="mt-0.5 text-xs text-text-secondary italic bg-surface p-2.5 rounded-xl border border-border">
              &quot;{request.businessJustification}&quot;
            </p>
          </div>
        </div>

        {/* Error Alert */}
        {formError && (
          <div role="alert" className="flex items-center gap-2 p-3 rounded-xl bg-danger-bg border border-danger text-danger-text text-xs">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* Approval Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <input type="hidden" {...register('requestId')} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-text-primary mb-1">
                Approved Capacity Limit ({request.unit})
              </label>
              <input maxLength={100}
                type="number"
                min={1}
                {...register('approvedLimit', { valueAsNumber: true })}
                className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:outline-none focus:ring-1 focus:ring-success"
              />
              {errors.approvedLimit && (
                <p className="mt-1 text-xs text-danger-text">{errors.approvedLimit.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-primary mb-1">
                Monthly Addon Surcharge (₹ INR)
              </label>
              <input maxLength={100}
                type="number"
                min={0}
                {...register('addonFeeMonthlyInr', { valueAsNumber: true })}
                className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:outline-none focus:ring-1 focus:ring-success"
              />
              {errors.addonFeeMonthlyInr && (
                <p className="mt-1 text-xs text-danger-text">{errors.addonFeeMonthlyInr.message}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-primary mb-1">
              SuperAdmin Approval Note
            </label>
            <textarea maxLength={1000}
              rows={2}
              {...register('reviewNotes')}
              className="w-full rounded-xl border border-border bg-input p-2.5 text-xs text-text-primary focus:outline-none focus:ring-1 focus:ring-success"
            />
            {errors.reviewNotes && (
              <p className="mt-1 text-xs text-danger-text">{errors.reviewNotes.message}</p>
            )}
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-2.5 border-t border-border pt-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isApproving}
              className="px-4 py-2 rounded-xl border border-border text-xs text-text-secondary hover:text-text-primary hover:bg-surface motion-safe:transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isApproving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-success hover:brightness-110 text-on-success text-xs font-bold motion-safe:transition-all shadow-card cursor-pointer disabled:opacity-50 motion-safe:active:scale-95"
            >
              {isApproving ? <Loader2 className="h-3.5 w-3.5 motion-safe:animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
              Confirm Approval & Expand Quota
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}