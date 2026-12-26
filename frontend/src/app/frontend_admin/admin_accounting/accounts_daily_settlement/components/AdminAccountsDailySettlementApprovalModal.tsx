// RESPONSIBILITY: RHF + Zod modal for approving and verifying daily cash handover settlements.
'use client';

import type { ApproveSettlementPayload, DailySettlementRecord } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/types/AdminAccountsDailySettlementTypes';
import {
  formatMinorUnitsPlain,
  formatPaiseToRupees,
  formatSettlementDate,
  getSettlementCurrencySpec,
  getSettlementCurrencySymbol,
  isSafeSettlementHttpUrl,
  parseMajorUnitsToMinor,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/AdminAccountsDailySettlementFormatters';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogHeader from '@/app/frontend_admin/components/ui/dialog/DialogHeader';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { displayValue } from '@/lib/display_value';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, ExternalLink, Loader2, ShieldCheck } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

type ApprovalFormValues = {
  verifiedRupees: string;
  adminNotes?: string;
};

interface AdminAccountsDailySettlementApprovalModalProps {
  record: DailySettlementRecord | null;
  isOpen: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (payload: ApproveSettlementPayload) => Promise<boolean>;
}

export function AdminAccountsDailySettlementApprovalModal({
  record,
  isOpen,
  isSubmitting,
  onClose,
  onConfirm,
}: AdminAccountsDailySettlementApprovalModalProps) {
  const t = useTranslations('ADMIN_ACCOUNTS_DAILY_SETTLEMENT.MODAL_APPROVE');
  const tRoot = useTranslations('ADMIN_ACCOUNTS_DAILY_SETTLEMENT');
  const locale = useLocale();

  const currencySpec = getSettlementCurrencySpec(record?.currency);
  const currencySymbol = getSettlementCurrencySymbol(record?.currency, locale);

  const approvalSchema = useMemo(
    () =>
      z.object({
        verifiedRupees: z
          .string()
          .trim()
          .min(1, t('VALIDATION_AMOUNT_REQUIRED'))
          .refine((val) => {
            const n = Number(val);
            return Number.isFinite(n) && n >= 0;
          }, t('VALIDATION_AMOUNT_INVALID'))
          .refine((val) => parseMajorUnitsToMinor(val, currencySpec.code) !== null, t('VALIDATION_AMOUNT_DECIMALS')),
        adminNotes: z.string().trim().max(2000, t('VALIDATION_NOTES_MAX')).optional(),
      }),
    [t, currencySpec.code],
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting: isFormSubmitting },
  } = useForm<ApprovalFormValues>({
    resolver: zodResolver(approvalSchema),
    defaultValues: {
      verifiedRupees: '',
      adminNotes: '',
    },
  });

  const recordId = record?.id ?? null;
  const initialActualCash = record?.actualHandoverCash ?? 0;
  const initialCurrency = currencySpec.code;
  useEffect(() => {
    if (isOpen && recordId !== null) {
      reset({
        verifiedRupees: formatMinorUnitsPlain(initialActualCash, initialCurrency),
        adminNotes: '',
      });
    }
  }, [isOpen, recordId, initialActualCash, initialCurrency, reset]);

  useEffect(() => {
    if (!isOpen || !isDirty || isSubmitting) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty, isOpen, isSubmitting]);

  if (!record) return null;

  const busy = isSubmitting || isFormSubmitting;
  const hasSafeSlipUrl = isSafeSettlementHttpUrl(record.bankDepositSlipUrl);
  const KNOWN_REASONS = new Set(['CASH_SHORTAGE', 'MISSING_SLIP', 'UNAUTHORIZED_EXPENSE', 'RECORD_MISMATCH']);
  const previousReason = record.discrepancyReason
    ? (KNOWN_REASONS.has(record.discrepancyReason) ? tRoot(`MODAL_FLAG.REASONS.${record.discrepancyReason}`) : record.discrepancyReason)
    : null;
  const hasPreviousFlagContext = Boolean(record.status === 'DISCREPANCY_FLAGGED' || previousReason || record.adminNotes || record.resolutionAction);

  const onFormSubmit = async (values: ApprovalFormValues) => {
    const minorNum = parseMajorUnitsToMinor(values.verifiedRupees, currencySpec.code);
    if (minorNum === null) return;
    const payload: ApproveSettlementPayload = {
      settlementId: record.id,
      verifiedCashAmount: minorNum,
      adminNotes: values.adminNotes?.trim() ? values.adminNotes.trim() : undefined,
    };

    const success = await onConfirm(payload);
    if (success) {
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
      <DialogContent className="max-w-lg">
        <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-4">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-success-text" aria-hidden="true" />
              <DialogTitle>{t('TITLE')}</DialogTitle>
            </div>
            <DialogDescription>{t('DESCRIPTION')}</DialogDescription>
          </DialogHeader>

          <div className="rounded-lg border border-border bg-surface-highlight p-3.5 text-xs space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <span className="text-text-secondary">{t('BRANCH')}:</span>
                <p className="font-semibold text-text-primary">{displayValue(record.branchName)}</p>
              </div>
              <div>
                <span className="text-text-secondary">{t('MANAGER')}:</span>
                <p className="font-semibold text-text-primary">{displayValue(record.managerName)}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 border-t border-border pt-2">
              <div>
                <span className="text-text-secondary">{formatSettlementDate(record.date, locale)}</span>
                <p className="text-text-primary">{displayValue(record.shiftName)}</p>
              </div>
              <div>
                <span className="text-text-secondary">{t('BANK_REF')}:</span>
                <p className="font-mono text-text-primary">{displayValue(record.bankReferenceNumber)}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 border-t border-border pt-2">
              <div>
                <span className="text-text-secondary">{t('EXPECTED')}:</span>
                <p className="font-mono text-text-primary font-medium">{formatPaiseToRupees(record.expectedClosingCash, locale, currencySpec.code)}</p>
              </div>
              <div>
                <span className="text-text-secondary">{t('ACTUAL')}:</span>
                <p className="font-mono text-text-primary font-semibold">{formatPaiseToRupees(record.actualHandoverCash, locale, currencySpec.code)}</p>
              </div>
            </div>

            {hasSafeSlipUrl && record.bankDepositSlipUrl ? (
              <div className="border-t border-border pt-2 flex items-center justify-between">
                <span className="text-text-secondary">{t('SLIP_LABEL')}:</span>
                <a
                  href={record.bankDepositSlipUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-primary-text hover:underline min-h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('VIEW_SLIP')}</span>
                </a>
              </div>
            ) : (
              <p className="border-t border-border pt-2 text-text-secondary italic">{t('NO_SLIP')}</p>
            )}
          </div>

          {hasPreviousFlagContext && (
            <div className="rounded-lg border border-warning bg-warning-bg p-3 text-xs space-y-1">
              <p className="font-semibold text-warning-text">
                {typeof tRoot.has === 'function' && tRoot.has('PREVIOUS_FLAG_CONTEXT') ? tRoot('PREVIOUS_FLAG_CONTEXT') : 'Previous Audit / Discrepancy Context'}
              </p>
              {previousReason && (
                <p className="text-text-primary"><span className="font-medium">{tRoot('MODAL_FLAG.REASON_LABEL')}:</span> {previousReason}</p>
              )}
              {record.resolutionAction && (
                <p className="text-text-primary"><span className="font-medium">{typeof tRoot.has === 'function' && tRoot.has('RESOLUTION_ACTION') ? tRoot('RESOLUTION_ACTION') : 'Resolution'}:</span> {tRoot(`RESOLUTION.${record.resolutionAction}`)}</p>
              )}
              {record.adminNotes && (
                <p className="text-text-secondary break-words">{record.adminNotes}</p>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="verified-cash-input" className="block text-sm font-medium text-text-primary">
              {t('VERIFIED_AMOUNT_LABEL').replace('(₹)', `(${currencySpec.code} ${currencySymbol})`).replace('(INR)', `(${currencySpec.code})`)}
            </label>
            <input
              id="verified-cash-input"
              type="number"
              step={currencySpec.decimals === 0 ? '1' : `0.${'0'.repeat(currencySpec.decimals - 1)}1`}
              min="0"
              aria-invalid={errors.verifiedRupees ? 'true' : 'false'}
              aria-describedby={errors.verifiedRupees ? 'verified-cash-error' : undefined}
              {...register('verifiedRupees')}
              className={`w-full min-h-11 rounded-md border bg-input px-3 py-2 text-sm text-text-primary font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                errors.verifiedRupees ? 'border-danger' : 'border-border-input'
              }`}
            />
            {errors.verifiedRupees && (
              <p id="verified-cash-error" role="alert" className="text-xs text-danger-text">
                {errors.verifiedRupees.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="approval-notes-input" className="block text-sm font-medium text-text-primary">
              {t('ADMIN_NOTES_LABEL')}
            </label>
            <textarea
              id="approval-notes-input"
              rows={2}
              maxLength={2000}
              placeholder={t('ADMIN_NOTES_PLACEHOLDER')}
              aria-invalid={errors.adminNotes ? 'true' : 'false'}
              aria-describedby={errors.adminNotes ? 'approval-notes-error' : undefined}
              {...register('adminNotes')}
              className={`w-full rounded-md border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                errors.adminNotes ? 'border-danger' : 'border-border-input'
              }`}
            />
            {errors.adminNotes && (
              <p id="approval-notes-error" role="alert" className="text-xs text-danger-text">
                {errors.adminNotes.message}
              </p>
            )}
          </div>

          <DialogFooter className="gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="min-h-11 rounded-md border border-border px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50"
            >
              {t('CANCEL')}
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex min-h-11 min-w-36 items-center justify-center gap-2 rounded-md bg-success px-4 py-2 text-sm font-semibold text-on-success hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" /> : <CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
              <span>{t('SUBMIT')}</span>
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default AdminAccountsDailySettlementApprovalModal;
