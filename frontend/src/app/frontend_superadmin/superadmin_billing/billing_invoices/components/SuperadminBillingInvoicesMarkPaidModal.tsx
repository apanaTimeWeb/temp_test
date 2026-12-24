'use client';

// RESPONSIBILITY: Record manual offline payment verification (UTR/reference required; never fakes gateway webhook) via RHF v7 + Zod.
// FLOW: PageClient -> SuperadminBillingInvoicesMarkPaidModal -> PATCH /billing/invoices/:invoiceId
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useForm, type FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocale, useTranslations } from 'next-intl';
import { CheckCircle2, ShieldAlert, X } from 'lucide-react';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import type { SuperadminBillingInvoiceSample } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/types/SuperadminBillingInvoicesTypes';
import { FormatCurrency } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesFormatters';
import { formatBillingInvoicesErrorTag } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesError';
import { useSuperadminBillingInvoicesConfirm } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/hooks/useSuperadminBillingInvoicesConfirm';
import { useSuperadminBillingInvoicesModalA11y } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/hooks/useSuperadminBillingInvoicesModalA11y';
import {
  SUPERADMIN_MARK_PAID_SCHEMA,
  type SuperadminMarkPaidFormValues,
} from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/schemas/superadmin_billing_invoices.schema';

interface SuperadminBillingInvoicesMarkPaidModalProps {
  invoice: SuperadminBillingInvoiceSample;
  onClose: () => void;
  onConfirmPaid: (params: {
    invoiceId: string;
    paidAmount: number;
    method: 'UPI' | 'Card' | 'NetBanking' | 'Bank Transfer';
    paymentReference: string;
    expectedRevision?: number;
  }) => Promise<void>;
  isSubmitting?: boolean;
}

const VALID_METHODS = new Set(['UPI', 'Card', 'NetBanking', 'Bank Transfer']);

export default function SuperadminBillingInvoicesMarkPaidModal({
  invoice, onClose, onConfirmPaid, isSubmitting = false,
}: SuperadminBillingInvoicesMarkPaidModalProps) {
  const tCopy = useTranslations('SUPERADMIN_BILLING');
  const locale = useLocale();
  const confirm = useSuperadminBillingInvoicesConfirm();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const alreadyPaid = Number(invoice.paidAmount ?? 0);
  const remaining = Math.max(0, Number(invoice.balanceDue ?? invoice.amount - alreadyPaid));
  const defaultMethod = VALID_METHODS.has(invoice.method)
    ? (invoice.method as SuperadminMarkPaidFormValues['method'])
    : 'UPI';

  useModalScrollLock(true);

  const { register, handleSubmit, reset, formState: { isDirty, errors } } = useForm<SuperadminMarkPaidFormValues>({
    resolver: zodResolver(SUPERADMIN_MARK_PAID_SCHEMA),
    defaultValues: {
      paidAmount: invoice.amount,
      method: defaultMethod,
      paymentReference: '',
      offlinePaymentConfirmed: false,
    },
  });

  useEffect(() => {
    setSubmitError(null);
    reset({ paidAmount: invoice.amount, method: defaultMethod, paymentReference: '', offlinePaymentConfirmed: false });
  }, [invoice.id, invoice.amount, defaultMethod, reset]);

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

  const focusFirstInvalid = (fieldErrors: FieldErrors<SuperadminMarkPaidFormValues>) => {
    const firstKey = Object.keys(fieldErrors)[0];
    const id = firstKey === 'paidAmount' ? 'mark-paid-amount'
      : firstKey === 'method' ? 'mark-paid-method'
        : firstKey === 'paymentReference' ? 'mark-paid-reference'
          : 'mark-paid-confirmed';
    const el = document.getElementById(id);
    if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.focus(); }
  };

  const onValid = async (values: SuperadminMarkPaidFormValues) => {
    setSubmitError(null);
    if (values.paidAmount <= alreadyPaid) {
      setSubmitError(tCopy('INVOICES.MARK_PAID_MIN_ERROR', { paid: FormatCurrency(Math.round(alreadyPaid * 100), 'INR', locale) }));
      document.getElementById('mark-paid-amount')?.focus();
      return;
    }
    if (values.paidAmount > invoice.amount) {
      setSubmitError(tCopy('INVOICES.MARK_PAID_MAX_ERROR', { max: FormatCurrency(Math.round(invoice.amount * 100), 'INR', locale) }));
      document.getElementById('mark-paid-amount')?.focus();
      return;
    }
    try {
      await onConfirmPaid({
        invoiceId: invoice.backendId ?? invoice.id,
        paidAmount: values.paidAmount,
        method: values.method,
        paymentReference: values.paymentReference.trim(),
        expectedRevision: invoice.revision,
      });
      onClose();
    } catch (err) {
      setSubmitError(`${tCopy('INVOICES.MARK_PAID_ERROR')}${formatBillingInvoicesErrorTag(err)}`);
    }
  };

  const fmt = (inr: number) => FormatCurrency(Math.round(inr * 100), 'INR', locale);

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mark-paid-modal-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-md"
      onClick={() => { if (!isSubmitting) void requestClose(); }}
    >
      <div
        ref={dialogRef}
        className="relative w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-2xl border border-border bg-overlay p-5 sm:p-6 shadow-dialog text-text-primary space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="text-success-text shrink-0" size={20} aria-hidden="true" />
            <div>
              <h2 id="mark-paid-modal-title" className="text-base font-bold text-text-primary">{tCopy('INVOICES.MARK_PAID_TITLE')}</h2>
              <p className="text-xs text-text-secondary font-mono">{tCopy('INVOICES.MARK_PAID_SUBTITLE', { id: invoice.id, tenant: invoice.tenant })}</p>
            </div>
          </div>
          <button type="button" disabled={isSubmitting} onClick={() => { if (!isSubmitting) void requestClose(); }} aria-label={tCopy('INVOICES.MARK_PAID_CLOSE_ARIA')} className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer disabled:opacity-50">
            <X size={18} />
          </button>
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-border bg-warning-bg p-3 text-xs text-warning-text">
          <ShieldAlert size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
          <span>{tCopy('INVOICES.MARK_PAID_HONEST_NOTE')}</span>
        </div>

        <div className="grid grid-cols-3 gap-2 rounded-xl border border-border bg-input p-3 text-xs">
          <div><span className="block text-text-secondary">{tCopy('INVOICES.ORIGINAL_AMOUNT')}</span><span className="font-mono font-bold text-text-primary">{fmt(invoice.amount)}</span></div>
          <div><span className="block text-text-secondary">{tCopy('INVOICES.MARK_PAID_ALREADY_PAID')}</span><span className="font-mono font-bold text-success-text">{fmt(alreadyPaid)}</span></div>
          <div><span className="block text-text-secondary">{tCopy('INVOICES.MARK_PAID_BALANCE_DUE')}</span><span className="font-mono font-bold text-danger-text">{fmt(remaining)}</span></div>
        </div>

        <form onSubmit={handleSubmit(onValid, focusFirstInvalid)} noValidate className="space-y-4 text-xs">
          {submitError && <div className="rounded-xl border border-border bg-danger-bg p-3 text-xs text-danger-text" role="alert">{submitError}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="mark-paid-amount" className="block text-text-secondary font-semibold mb-1">{tCopy('INVOICES.MARK_PAID_TOTAL_RECEIVED_LABEL')}</label>
              <input id="mark-paid-amount" type="number" step="0.01" min={0.01} max={invoice.amount} aria-invalid={Boolean(errors.paidAmount)} {...register('paidAmount', { setValueAs: (v: unknown) => { if (typeof v === 'number') return Number.isFinite(v) ? v : undefined; if (typeof v !== 'string' || v.trim() === '') return undefined; return Number(v); } })} className={`w-full min-h-11 px-3 py-2 rounded-xl border bg-input text-text-primary font-mono font-bold focus:outline-none focus:ring-2 focus:ring-focus-ring ${errors.paidAmount ? 'border-danger-border' : 'border-border'}`} />
              {errors.paidAmount && <p className="mt-1 text-xs text-danger-text" role="alert">{errors.paidAmount.message}</p>}
            </div>
            <div>
              <label htmlFor="mark-paid-method" className="block text-text-secondary font-semibold mb-1">{tCopy('INVOICES.METHOD_LABEL')}</label>
              <select id="mark-paid-method" {...register('method')} className="w-full min-h-11 px-3 py-2 rounded-xl border border-border bg-input text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring cursor-pointer">
                <option value="UPI" className="bg-popover text-text-primary">{tCopy('INVOICES.METHOD_UPI')}</option>
                <option value="Card" className="bg-popover text-text-primary">{tCopy('INVOICES.METHOD_CARD')}</option>
                <option value="NetBanking" className="bg-popover text-text-primary">{tCopy('INVOICES.METHOD_NETBANKING')}</option>
                <option value="Bank Transfer" className="bg-popover text-text-primary">{tCopy('INVOICES.METHOD_BANK')}</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="mark-paid-reference" className="block text-text-secondary font-semibold mb-1">{tCopy('INVOICES.MARK_PAID_REF_LABEL')}</label>
            <input id="mark-paid-reference" type="text" maxLength={120} placeholder={tCopy('INVOICES.MARK_PAID_REF_PLACEHOLDER')} aria-invalid={Boolean(errors.paymentReference)} {...register('paymentReference')} className={`w-full min-h-11 px-3 py-2 rounded-xl border bg-input text-text-primary font-mono focus:outline-none focus:ring-2 focus:ring-focus-ring ${errors.paymentReference ? 'border-danger-border' : 'border-border'}`} />
            {errors.paymentReference && <p className="mt-1 text-xs text-danger-text" role="alert">{errors.paymentReference.message}</p>}
          </div>

          <label htmlFor="mark-paid-confirmed" className="flex items-start gap-2.5 rounded-xl border border-border bg-card p-3 cursor-pointer">
            <input id="mark-paid-confirmed" type="checkbox" {...register('offlinePaymentConfirmed')} className="mt-0.5 h-4 w-4 accent-primary shrink-0" />
            <span className="text-text-primary leading-relaxed">{tCopy('INVOICES.MARK_PAID_CONFIRM_CHECK')}</span>
          </label>
          {errors.offlinePaymentConfirmed && <p className="text-xs text-danger-text" role="alert">{errors.offlinePaymentConfirmed.message}</p>}

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3 pt-3 border-t border-border">
            <button type="button" disabled={isSubmitting} onClick={() => { void requestClose(); }} className="min-h-11 px-4 py-2 rounded-xl border border-border bg-input text-text-primary hover:bg-surface-hover font-semibold cursor-pointer disabled:opacity-50">{tCopy('COPY.CANCEL')}</button>
            <button type="submit" disabled={isSubmitting} className="min-h-11 inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-xl bg-primary text-on-primary font-bold hover:bg-primary-hover cursor-pointer disabled:opacity-50" data-testid="superadmin_billing_invoices-mark-paid-submit">
              <CheckCircle2 size={16} aria-hidden="true" />
              <span>{isSubmitting ? tCopy('INVOICES.MARK_PAID_SAVING') : tCopy('INVOICES.MARK_PAID_SUBMIT')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : null;
}
