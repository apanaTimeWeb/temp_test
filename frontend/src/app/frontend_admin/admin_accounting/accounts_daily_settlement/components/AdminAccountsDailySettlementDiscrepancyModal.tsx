// RESPONSIBILITY: RHF + Zod modal for flagging cash settlement discrepancies with recovery strategy.
'use client';

import type {
  DailySettlementRecord,
  DiscrepancyResolutionAction,
  FlagDiscrepancyPayload,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/types/AdminAccountsDailySettlementTypes';
import { formatPaiseToRupees } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/AdminAccountsDailySettlementFormatters';
import { displayValue } from '@/lib/display_value';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogHeader from '@/app/frontend_admin/components/ui/dialog/DialogHeader';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, ArrowRightCircle, CheckCircle2, CreditCard, Flag, Loader2, ShieldAlert } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

type DiscrepancyFormValues = {
  reason: 'CASH_SHORTAGE' | 'MISSING_SLIP' | 'UNAUTHORIZED_EXPENSE' | 'RECORD_MISMATCH';
  resolutionAction: DiscrepancyResolutionAction;
  notes: string;
};

const RESOLUTION_CARDS: ReadonlyArray<{
  action: DiscrepancyResolutionAction;
  titleKey: string;
  descKey: string;
  activeClass: string;
  radioClass: string;
  icon: typeof CreditCard;
  iconClass: string;
}> = [
  { action: 'DEDUCT_SALARY', titleKey: 'RESOLUTION_CARDS.DEDUCT_SALARY_TITLE', descKey: 'RESOLUTION_CARDS.DEDUCT_SALARY_DESC', activeClass: 'border-danger bg-danger-bg ring-1 ring-danger', radioClass: 'text-danger-text focus:ring-danger', icon: CreditCard, iconClass: 'text-danger-text' },
  { action: 'CARRY_FORWARD', titleKey: 'RESOLUTION_CARDS.CARRY_FORWARD_TITLE', descKey: 'RESOLUTION_CARDS.CARRY_FORWARD_DESC', activeClass: 'border-warning bg-warning-bg ring-1 ring-warning', radioClass: 'text-warning-text focus:ring-warning', icon: ArrowRightCircle, iconClass: 'text-warning-text' },
  { action: 'IMMEDIATE_DEPOSIT', titleKey: 'RESOLUTION_CARDS.IMMEDIATE_DEPOSIT_TITLE', descKey: 'RESOLUTION_CARDS.IMMEDIATE_DEPOSIT_DESC', activeClass: 'border-success bg-success-bg ring-1 ring-success', radioClass: 'text-success-text focus:ring-success', icon: CheckCircle2, iconClass: 'text-success-text' },
  { action: 'WRITE_OFF', titleKey: 'RESOLUTION_CARDS.WRITE_OFF_TITLE', descKey: 'RESOLUTION_CARDS.WRITE_OFF_DESC', activeClass: 'border-border-focus bg-surface-highlight ring-1 ring-primary', radioClass: 'text-primary-text focus:ring-focus-ring', icon: ShieldAlert, iconClass: 'text-text-secondary' },
];

interface AdminAccountsDailySettlementDiscrepancyModalProps {
  record: DailySettlementRecord | null;
  isOpen: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (payload: FlagDiscrepancyPayload) => Promise<boolean>;
}

export function AdminAccountsDailySettlementDiscrepancyModal({
  record,
  isOpen,
  isSubmitting,
  onClose,
  onConfirm,
}: AdminAccountsDailySettlementDiscrepancyModalProps) {
  const t = useTranslations('ADMIN_ACCOUNTS_DAILY_SETTLEMENT.MODAL_FLAG');
  const locale = useLocale();
  const discrepancySchema = useMemo(
    () =>
      z.object({
        reason: z.enum(['CASH_SHORTAGE', 'MISSING_SLIP', 'UNAUTHORIZED_EXPENSE', 'RECORD_MISMATCH']),
        resolutionAction: z.enum(['DEDUCT_SALARY', 'CARRY_FORWARD', 'IMMEDIATE_DEPOSIT', 'WRITE_OFF']),
        notes: z.string().trim().min(5, t('VALIDATION_NOTES_MIN')).max(2000, t('VALIDATION_NOTES_MAX')),
      }),
    [t],
  );
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isDirty },
  } = useForm<DiscrepancyFormValues>({
    resolver: zodResolver(discrepancySchema),
    defaultValues: {
      reason: 'CASH_SHORTAGE',
      resolutionAction: 'DEDUCT_SALARY',
      notes: '',
    },
  });

  const recordId = record?.id ?? null;
  const existingReason = record?.discrepancyReason;
  const existingAction = record?.resolutionAction;
  const existingNotes = record?.adminNotes;
  useEffect(() => {
    if (isOpen && recordId !== null) {
      const validReason = existingReason === 'CASH_SHORTAGE' || existingReason === 'MISSING_SLIP' || existingReason === 'UNAUTHORIZED_EXPENSE' || existingReason === 'RECORD_MISMATCH'
        ? existingReason
        : 'CASH_SHORTAGE';
      reset({
        reason: validReason,
        resolutionAction: existingAction ?? 'DEDUCT_SALARY',
        notes: existingNotes ?? '',
      });
    }
  }, [isOpen, recordId, existingReason, existingAction, existingNotes, reset]);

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

  const resolutionAction = watch('resolutionAction');

  const submitForm = handleSubmit(async (values) => {
    const success = await onConfirm({
      settlementId: record.id,
      discrepancyReason: values.reason,
      resolutionAction: values.resolutionAction,
      adminNotes: values.notes.trim(),
    });
    if (success) onClose();
  });

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open && !isSubmitting) onClose(); }}>
      <DialogContent className="max-w-lg">
        <form onSubmit={submitForm} className="space-y-4">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-danger-text" aria-hidden="true" />
              <DialogTitle>{t('TITLE')}</DialogTitle>
            </div>
            <DialogDescription>{t('DESCRIPTION')}</DialogDescription>
          </DialogHeader>

          <div className="rounded-lg border border-danger bg-danger-bg p-3 text-xs space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-text-secondary">{t('BRANCH')}:</span>
                <p className="font-semibold text-text-primary">{displayValue(record.branchName)}</p>
              </div>
              <div>
                <span className="text-text-secondary">{t('MANAGER')}:</span>
                <p className="font-semibold text-text-primary">{displayValue(record.managerName)}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 border-t border-border pt-2">
              <div>
                <span className="text-text-secondary">{t('EXPECTED')}:</span>
                <p className="font-mono text-text-primary font-medium">{formatPaiseToRupees(record.expectedClosingCash, locale, record.currency)}</p>
              </div>
              <div>
                <span className="text-text-secondary">{t('REPORTED_HANDOVER')}:</span>
                <p className="font-mono text-text-primary font-semibold">{formatPaiseToRupees(record.actualHandoverCash, locale, record.currency)}</p>
              </div>
            </div>

            <div className="border-t border-border pt-2 flex items-center justify-between">
              <span className="text-text-secondary">{t('CALCULATED_VARIANCE')}:</span>
              <span className={`font-mono font-bold ${record.difference < 0 ? 'text-danger-text' : 'text-success-text'}`}>
                {formatPaiseToRupees(record.difference, locale, record.currency)}
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="discrepancy-reason" className="block text-xs font-semibold text-text-primary">
              {t('REASON_LABEL')}
            </label>
            <select
              id="discrepancy-reason"
              {...register('reason')}
              disabled={isSubmitting}
              className="min-h-11 w-full rounded-md border border-border-input bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50"
            >
              <option value="CASH_SHORTAGE">{t('REASONS.CASH_SHORTAGE')}</option>
              <option value="MISSING_SLIP">{t('REASONS.MISSING_SLIP')}</option>
              <option value="UNAUTHORIZED_EXPENSE">{t('REASONS.UNAUTHORIZED_EXPENSE')}</option>
              <option value="RECORD_MISMATCH">{t('REASONS.RECORD_MISMATCH')}</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-text-primary">
              {t('RESOLUTION_LABEL')}
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {RESOLUTION_CARDS.map((card) => {
                const CardIcon = card.icon;
                const isSelected = resolutionAction === card.action;
                return (
                  <label
                    key={card.action}
                    className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 motion-safe:transition-colors ${
                      isSelected ? card.activeClass : 'border-border bg-card hover:bg-surface-hover'
                    }`}
                  >
                    <input
                      type="radio"
                      name="resolutionAction"
                      value={card.action}
                      checked={isSelected}
                      onChange={() => setValue('resolutionAction', card.action, { shouldDirty: true })}
                      className={`mt-0.5 ${card.radioClass}`}
                    />
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-text-primary">
                        <CardIcon className={`h-3.5 w-3.5 ${card.iconClass}`} aria-hidden="true" />
                        <span>{t(card.titleKey)}</span>
                      </div>
                      <p className="text-xs text-text-secondary leading-tight">
                        {t(card.descKey, { manager: displayValue(record.managerName) })}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="discrepancy-notes" className="block text-xs font-semibold text-text-primary">
              {t('NOTES_LABEL')}
            </label>
            <textarea
              maxLength={2000}
              id="discrepancy-notes"
              rows={3}
              {...register('notes')}
              placeholder={t('NOTES_PLACEHOLDER')}
              disabled={isSubmitting}
              required
              aria-invalid={errors.notes ? 'true' : 'false'}
              aria-describedby={errors.notes ? 'discrepancy-notes-error' : undefined}
              className={`w-full rounded-md border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 ${
                errors.notes ? 'border-danger' : 'border-border-input'
              }`}
            />
            {errors.notes?.message && (
              <p id="discrepancy-notes-error" role="alert" className="text-xs text-danger-text font-medium">
                {errors.notes.message}
              </p>
            )}
          </div>

          <DialogFooter className="gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="min-h-11 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50"
            >
              {t('CANCEL')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex min-h-11 min-w-44 items-center justify-center gap-1.5 rounded-md bg-danger px-4 py-2 text-sm font-medium text-on-danger hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 motion-safe:transition-opacity"
            >
              {isSubmitting ? <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" /> : <Flag className="h-4 w-4" aria-hidden="true" />}
              <span>{isSubmitting ? t('SUBMITTING') : t('SUBMIT')}</span>
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default AdminAccountsDailySettlementDiscrepancyModal;
