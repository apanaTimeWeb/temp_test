// components/SuperadminUsageQuotaRequestsApproveModal.tsx
// RESPONSIBILITY: Accessible modal for reviewing and logging quota request approval decisions (Plan Upgrade required to activate live limits).
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { X, CheckCircle2, ShieldCheck, AlertCircle, AlertTriangle, ExternalLink, Loader2 } from 'lucide-react';
import { SUPERADMIN_USAGE_QUOTA_REQUESTS_ROUTES } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/config/superadmin_usage_quota_requests.url_config';
import type { QuotaUpgradeRequestRecord } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/types/SuperadminUsageQuotaRequestsTypes';
import {
  ApproveQuotaRequestSchema,
  type ApproveQuotaRequestFormValues,
} from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/schemas/SuperadminUsageQuotaRequestsSchemas';
import { useSuperadminUsageQuotaRequestsMutations } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/hooks/useSuperadminUsageQuotaRequestsMutations';
import { toast } from '@/lib/toast';

interface SuperadminUsageQuotaRequestsApproveModalProps {
  request: QuotaUpgradeRequestRecord | null;
  isOpen: boolean;
  onClose: () => void;
}

function isAlreadyReviewedError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const rec = error as Record<string, unknown>;
  const status = typeof rec.statusCode === 'number' ? rec.statusCode : typeof rec.status === 'number' ? rec.status : undefined;
  const code = typeof rec.errorCode === 'string' ? rec.errorCode.toUpperCase() : '';
  return status === 409 || code.includes('ALREADY_REVIEWED');
}

export function SuperadminUsageQuotaRequestsApproveModal({
  request,
  isOpen,
  onClose,
}: SuperadminUsageQuotaRequestsApproveModalProps) {
  const t = useTranslations('SUPERADMIN_USAGE_QUOTA_REQUESTS');
  const { approveRequest, isApproving } = useSuperadminUsageQuotaRequestsMutations();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
    reset,
  } = useForm<ApproveQuotaRequestFormValues>({
    resolver: zodResolver(ApproveQuotaRequestSchema),
    values: request
      ? {
          requestId: request.id,
          approvedLimit: request.requestedLimit,
          addonFeeMonthlyInr: request.addonFeeMonthlyInr ?? 0,
          reviewNotes: `Approved ${request.resourceType} quote (${request.requestedLimit} ${request.unit}) for ${request.libraryName}. Apply via Plan Upgrade.`.slice(0, 500),
        }
      : undefined,
  });

  useEffect(() => {
    if (!isOpen || !request) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isApproving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, request, isApproving, onClose]);

  if (!isOpen || !request) return null;

  const delta = request.requestedLimit - request.currentLimit;
  const deltaLabel = delta >= 0 ? `+${delta}` : String(delta);
  const watchedLimit = watch('approvedLimit');
  const isBelowCurrentUsage = Number.isFinite(watchedLimit) && watchedLimit > 0 && watchedLimit < request.currentUsage;

  const onSubmit = async (data: ApproveQuotaRequestFormValues) => {
    try {
      setFormError(null);
      await approveRequest(data);
      toast.success(t('toast_approved_upgrade_required'), { id: 'sa-quota-request-approved' });
      reset();
      onClose();
    } catch (error) {
      setFormError(
        isAlreadyReviewedError(error) ? t('modal_error_already_reviewed') : t('modal_error_approve_failed'),
      );
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="approve-quota-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isApproving) onClose();
      }}
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-md motion-safe:animate-in fade-in motion-safe:duration-200"
    >
      <div className="w-full max-w-lg rounded-2xl border border-success-border bg-overlay p-6 shadow-dialog space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-success-bg text-success-text border border-success-border shadow-xs">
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
            disabled={isApproving}
            onClick={onClose}
            className="rounded-xl p-1.5 text-text-secondary hover:text-text-primary hover:bg-surface motion-safe:transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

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
              {request.requestedLimit} {request.unit} ({deltaLabel})
            </span>
          </div>
          <div className="border-t border-border pt-2 text-text-primary">
            <span className="font-bold text-text-secondary">Justification:</span>
            <p className="mt-0.5 text-xs text-text-secondary italic bg-surface p-2.5 rounded-xl border border-border">
              &quot;{request.businessJustification}&quot;
            </p>
          </div>
        </div>

        {formError && (
          <div role="alert" className="flex items-center gap-2 p-3 rounded-xl bg-danger-bg border border-danger-border text-danger-text text-xs">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <input type="hidden" {...register('requestId')} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="approve-limit-input" className="block text-xs font-semibold text-text-primary mb-1">
                Approved Capacity Limit ({request.unit})
              </label>
              <input
                id="approve-limit-input"
                type="number"
                min={1}
                max={1000000}
                {...register('approvedLimit', { valueAsNumber: true })}
                className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:outline-none focus:ring-1 focus:ring-focus-ring"
              />
              {errors.approvedLimit && (
                <p className="mt-1 text-xs text-danger-text">{errors.approvedLimit.message}</p>
              )}
              {isBelowCurrentUsage && (
                <p className="mt-1 text-xs text-warning-text">{t('modal_below_usage_warning', { usage: request.currentUsage })}</p>
              )}
            </div>

            <div>
              <label htmlFor="approve-addon-fee-input" className="block text-xs font-semibold text-text-primary mb-1">
                Monthly Addon Surcharge (₹ INR)
              </label>
              <input
                id="approve-addon-fee-input"
                type="number"
                min={0}
                max={10000000}
                {...register('addonFeeMonthlyInr', { valueAsNumber: true })}
                className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:outline-none focus:ring-1 focus:ring-focus-ring"
              />
              {errors.addonFeeMonthlyInr && (
                <p className="mt-1 text-xs text-danger-text">{errors.addonFeeMonthlyInr.message}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="approve-review-notes-input" className="block text-xs font-semibold text-text-primary mb-1">
              SuperAdmin Approval Note
            </label>
            <textarea
              id="approve-review-notes-input"
              maxLength={500}
              rows={2}
              {...register('reviewNotes')}
              className="w-full rounded-xl border border-border bg-input p-2.5 text-xs text-text-primary focus:outline-none focus:ring-1 focus:ring-focus-ring"
            />
            {errors.reviewNotes && (
              <p className="mt-1 text-xs text-danger-text">{errors.reviewNotes.message}</p>
            )}
          </div>

          <div className="rounded-xl border border-warning-border bg-warning-bg p-3 text-xs text-warning-text space-y-2" role="note">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-bold">{t('modal_policy_title')}</p>
                <p className="leading-relaxed">{t('modal_policy_body')}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 ps-6">
              <Link
                href={SUPERADMIN_USAGE_QUOTA_REQUESTS_ROUTES.subscriptions}
                className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 hover:opacity-80"
              >
                {t('modal_open_subscriptions')}
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </Link>
              <Link
                href={SUPERADMIN_USAGE_QUOTA_REQUESTS_ROUTES.plans}
                className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 hover:opacity-80"
              >
                {t('modal_open_plans')}
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-border pt-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isApproving}
              className="px-4 py-2 rounded-xl border border-border text-xs text-text-secondary hover:text-text-primary hover:bg-surface motion-safe:transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isApproving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-success hover:brightness-110 text-text-on-success text-xs font-bold motion-safe:transition-all shadow-card cursor-pointer disabled:opacity-50 motion-safe:active:scale-95"
            >
              {isApproving ? <Loader2 className="h-3.5 w-3.5 motion-safe:animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
              {t('modal_confirm_approval')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
