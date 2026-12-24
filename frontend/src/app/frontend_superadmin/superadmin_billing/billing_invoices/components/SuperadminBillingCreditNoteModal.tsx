'use client';

// RESPONSIBILITY: Issue GST credit notes with RHF v7 + Zod validation, focus trap, dirty-close confirmation, and EN/HI i18n.
import { useCallback, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useForm, type FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocale, useTranslations } from 'next-intl';
import { RotateCcw, X } from 'lucide-react';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import type { SuperadminBillingInvoiceSample } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/types/SuperadminBillingInvoicesTypes';
import { FormatCurrency } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesFormatters';
import { formatBillingInvoicesErrorTag } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesError';
import { useSuperadminBillingInvoicesConfirm } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/hooks/useSuperadminBillingInvoicesConfirm';
import { useSuperadminBillingInvoicesModalA11y } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/hooks/useSuperadminBillingInvoicesModalA11y';
import {
  SUPERADMIN_CREDIT_NOTE_SCHEMA,
  type SuperadminCreditNoteFormValues,
} from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/schemas/superadmin_billing_invoices.schema';

interface SuperadminBillingCreditNoteModalProps {
  invoice: SuperadminBillingInvoiceSample;
  onClose: () => void;
  onCreditNoteIssued: (creditNoteId: string, amount: number, reason: string) => Promise<void> | void;
  isSubmitting?: boolean;
}

export default function SuperadminBillingCreditNoteModal({
  invoice, onClose, onCreditNoteIssued, isSubmitting = false,
}: SuperadminBillingCreditNoteModalProps) {
  const tCopy = useTranslations('SUPERADMIN_BILLING');
  const locale = useLocale();
  const confirm = useSuperadminBillingInvoicesConfirm();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useModalScrollLock(true);

  const maxCreditable = Math.max(0, Number(invoice.balanceDue ?? invoice.amount));
  const hasCreditableBalance = maxCreditable >= 1;

  const { register, handleSubmit, formState: { isDirty, errors } } = useForm<SuperadminCreditNoteFormValues>({
    resolver: zodResolver(SUPERADMIN_CREDIT_NOTE_SCHEMA),
    defaultValues: { amount: hasCreditableBalance ? maxCreditable : 0, reason: 'Cancellation', notes: '' },
  });

  const requestClose = useCallback(async () => {
    if (isDirty) {
      const ok = await confirm(tCopy('COPY.UNSAVED_CHANGES_WARNING'), { destructive: true });
      if (!ok) return;
    }
    onClose();
  }, [isDirty, confirm, tCopy, onClose]);

  useSuperadminBillingInvoicesModalA11y({
    isOpen: true,
    isDirty,
    containerRef: dialogRef,
    onRequestClose: () => { void requestClose(); },
  });

  const focusFirstInvalid = (fieldErrors: FieldErrors<SuperadminCreditNoteFormValues>) => {
    const firstKey = Object.keys(fieldErrors)[0];
    const id = firstKey === 'amount' ? 'credit-note-amount' : firstKey === 'reason' ? 'credit-note-reason' : 'credit-note-notes';
    const el = document.getElementById(id);
    if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.focus(); }
  };

  const onValid = async (values: SuperadminCreditNoteFormValues) => {
    setSubmitError(null);
    if (values.amount > maxCreditable) {
      setSubmitError(tCopy('INVOICES.CREDIT_NOTE_MAX_ERROR', {
        min: FormatCurrency(100, 'INR', locale),
        max: FormatCurrency(Math.round(maxCreditable * 100), 'INR', locale),
      }));
      document.getElementById('credit-note-amount')?.focus();
      return;
    }
    const suffix = globalThis.crypto?.randomUUID?.().replace(/-/g, '').slice(0, 6).toUpperCase() || Date.now().toString(36).toUpperCase();
    const cnId = `CN-${new Date().getFullYear()}-${suffix}`;
    const trimmedNotes = values.notes.trim();
    const combinedReason = (trimmedNotes ? `${values.reason} — ${trimmedNotes}` : values.reason).slice(0, 500);
    try {
      await onCreditNoteIssued(cnId, values.amount, combinedReason);
      onClose();
    } catch (err) {
      setSubmitError(`${tCopy('INVOICES.CREDIT_NOTE_ERROR')}${formatBillingInvoicesErrorTag(err)}`);
    }
  };

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="credit-note-modal-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-md"
      onClick={() => { if (!isSubmitting) void requestClose(); }}
    >
      <div
        ref={dialogRef}
        className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-overlay p-6 shadow-dialog text-text-primary"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => { if (!isSubmitting) void requestClose(); }}
          className="absolute top-3 right-3 inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          aria-label={tCopy('INVOICES.CREDIT_NOTE_CLOSE_ARIA')}
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-2 mb-4 border-b border-border pb-3 pr-8">
          <RotateCcw className="text-warning-text shrink-0" size={20} aria-hidden="true" />
          <div>
            <h3 id="credit-note-modal-title" className="text-base font-bold text-text-primary">
              {tCopy('INVOICES.CREDIT_NOTE_TITLE')}
            </h3>
            <p className="text-xs text-text-secondary">{tCopy('INVOICES.CREDIT_NOTE_SUBTITLE', { id: invoice.id, tenant: invoice.tenant })}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onValid, focusFirstInvalid)} noValidate className="space-y-4 text-xs">
          {!hasCreditableBalance && (
            <div className="rounded-xl border border-border bg-warning-bg p-3 text-xs text-warning-text" role="status">
              {tCopy('INVOICES.CREDIT_NOTE_NO_BALANCE')}
            </div>
          )}
          {submitError && (
            <div className="rounded-xl border border-border bg-danger-bg p-3 text-xs text-danger-text" role="alert">
              {submitError}
            </div>
          )}
          <div className="p-3 rounded-xl border border-border bg-primary-subtle grid grid-cols-1 sm:grid-cols-2 gap-2 text-text-primary">
            <div>
              <span className="text-text-secondary block text-xs">{tCopy('INVOICES.ORIGINAL_AMOUNT')}</span>
              <span className="font-mono font-bold text-text-primary text-sm">
                {FormatCurrency(Math.round(invoice.amount * 100), 'INR', locale)}
              </span>
            </div>
            <div>
              <span className="text-text-secondary block text-xs">{tCopy('INVOICES.GST_TREATMENT')}</span>
              <span className="font-semibold text-success-text">{tCopy('INVOICES.GST_ADJUSTMENT_LABEL')}</span>
            </div>
          </div>

          <div>
            <label htmlFor="credit-note-amount" className="block text-text-secondary mb-1 font-medium">
              {tCopy('INVOICES.CREDIT_AMOUNT_LABEL')}
            </label>
            <input
              id="credit-note-amount"
              type="number"
              min={1}
              max={maxCreditable}
              aria-invalid={Boolean(errors.amount)}
              {...register('amount', { setValueAs: (v: unknown) => {
              if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
              if (typeof v !== 'string' || v.trim() === '') return undefined;
              return Number(v);
            } })}
              className={`w-full px-3 py-2 rounded-xl border bg-input text-text-primary font-mono font-bold focus:outline-none focus:ring-2 focus:ring-focus-ring ${errors.amount ? 'border-danger-border' : 'border-border'}`}
            />
            {errors.amount && <p className="mt-1 text-xs text-danger-text" role="alert">{errors.amount.message}</p>}
          </div>

          <div>
            <label htmlFor="credit-note-reason" className="block text-text-secondary mb-1 font-medium">
              {tCopy('INVOICES.CREDIT_REASON_LABEL')}
            </label>
            <select
              id="credit-note-reason"
              {...register('reason')}
              className="w-full px-3 py-2 rounded-xl border border-border bg-input text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring cursor-pointer"
            >
              <option value="Cancellation" className="bg-popover text-text-primary">{tCopy('INVOICES.REASON_CANCELLATION')}</option>
              <option value="Billing Error" className="bg-popover text-text-primary">{tCopy('INVOICES.REASON_BILLING_ERROR')}</option>
              <option value="Plan Downgrade" className="bg-popover text-text-primary">{tCopy('INVOICES.REASON_DOWNGRADE')}</option>
              <option value="Goodwill Refund" className="bg-popover text-text-primary">{tCopy('INVOICES.REASON_GOODWILL')}</option>
            </select>
          </div>

          <div>
            <label htmlFor="credit-note-notes" className="block text-text-secondary mb-1 font-medium">
              {tCopy('INVOICES.CREDIT_NOTES_LABEL')}
            </label>
            <textarea
              id="credit-note-notes"
              maxLength={460}
              rows={2}
              placeholder={tCopy('INVOICES.CREDIT_NOTES_PLACEHOLDER')}
              {...register('notes')}
              className="w-full px-3 py-2 rounded-xl border border-border bg-input text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring"
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3 pt-3 border-t border-border">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => { void requestClose(); }}
              className="px-4 py-2 rounded-xl border border-border bg-input text-text-primary hover:bg-surface-hover text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {tCopy('COPY.CANCEL')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !hasCreditableBalance}
              className="min-h-11 px-4 py-2 rounded-xl bg-warning hover:opacity-90 text-on-warning text-xs font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? tCopy('INVOICES.CREDIT_NOTE_ISSUING') : tCopy('INVOICES.CREDIT_NOTE_SUBMIT')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : null;
}
