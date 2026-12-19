// RESPONSIBILITY: RHF + Zod modal for approving and verifying daily cash handover settlements.
'use client';

import type { ApproveSettlementPayload, DailySettlementRecord } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/types/AdminAccountsDailySettlementTypes';
import { formatPaiseToRupees, formatSettlementDate } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/AdminAccountsDailySettlementFormatters';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogHeader from '@/app/frontend_admin/components/ui/dialog/DialogHeader';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { displayValue } from '@/lib/display_value';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, ExternalLink, Loader2, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

const ApprovalFormSchema = z.object({
  verifiedRupees: z
    .string()
    .trim()
    .min(1, 'Verified cash amount is required')
    .refine((val) => {
      const n = Number(val);
      return Number.isFinite(n) && n >= 0;
    }, 'Please enter a valid non-negative cash amount'),
  adminNotes: z.string().trim().max(500, 'Notes cannot exceed 500 characters').optional(),
});

type ApprovalFormValues = z.infer<typeof ApprovalFormSchema>;

interface Props {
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
}: Props) {
  const t = useTranslations('ADMIN_ACCOUNTS_DAILY_SETTLEMENT.MODAL_APPROVE');
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting: isFormSubmitting },
  } = useForm<ApprovalFormValues>({
    resolver: zodResolver(ApprovalFormSchema),
    defaultValues: {
      verifiedRupees: '',
      adminNotes: '',
    },
  });

  useEffect(() => {
    if (record) {
      reset({
        verifiedRupees: (record.actualHandoverCash / 100).toString(),
        adminNotes: '',
      });
    }
  }, [record, reset]);

  if (!record) return null;

  const busy = isSubmitting || isFormSubmitting;

  const onFormSubmit = async (values: ApprovalFormValues) => {
    const parsedRupees = Number(values.verifiedRupees);
    const payload: ApproveSettlementPayload = {
      settlementId: record.id,
      verifiedCashAmount: Math.round(parsedRupees * 100),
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
                <span className="text-text-secondary">{formatSettlementDate(record.date)}</span>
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
                <p className="font-mono text-text-primary font-medium">{formatPaiseToRupees(record.expectedClosingCash)}</p>
              </div>
              <div>
                <span className="text-text-secondary">{t('ACTUAL')}:</span>
                <p className="font-mono text-text-primary font-semibold">{formatPaiseToRupees(record.actualHandoverCash)}</p>
              </div>
            </div>

            {record.bankDepositSlipUrl ? (
              <div className="border-t border-border pt-2 flex items-center justify-between">
                <span className="text-text-secondary">{t('BANK_REF')}:</span>
                <a
                  href={record.bankDepositSlipUrl}
                  target="_blank"
                  rel="noreferrer"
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

          <div className="space-y-1.5">
            <label htmlFor="verified-cash-input" className="block text-sm font-medium text-text-primary">
              {t('VERIFIED_AMOUNT_LABEL')}
            </label>
            <input
              id="verified-cash-input"
              type="number"
              step="0.01"
              min="0"
              aria-invalid={errors.verifiedRupees ? 'true' : 'false'}
              aria-describedby={errors.verifiedRupees ? 'verified-cash-error' : undefined}
              {...register('verifiedRupees')}
              className="w-full min-h-11 rounded-md border border-border-input bg-input px-3 py-2 text-sm text-text-primary font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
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
              maxLength={500}
              placeholder={t('ADMIN_NOTES_PLACEHOLDER')}
              aria-invalid={errors.adminNotes ? 'true' : 'false'}
              aria-describedby={errors.adminNotes ? 'approval-notes-error' : undefined}
              {...register('adminNotes')}
              className="w-full rounded-md border border-border-input bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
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
              className="inline-flex min-h-11 min-w-[140px] items-center justify-center gap-2 rounded-md bg-success px-4 py-2 text-sm font-semibold text-on-success hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50"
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
