'use client';

// RESPONSIBILITY: Run idempotent recurring invoice generation (Dry Run preview + confirmed execution) against active SaaS subscriptions.
// FLOW: PageClient -> SuperadminBillingInvoicesAutoGenerateModal -> POST /billing/invoices/auto-generate
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslations } from 'next-intl';
import { CheckCircle2, Info, Play, Search, X } from 'lucide-react';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { SUPERADMIN_AUTO_GENERATE_SCHEMA } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/schemas/superadmin_billing_invoices.schema';
import { formatBillingInvoicesErrorTag } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesError';
import { useSuperadminBillingInvoicesConfirm } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/hooks/useSuperadminBillingInvoicesConfirm';
import { useSuperadminBillingInvoicesModalA11y } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/hooks/useSuperadminBillingInvoicesModalA11y';

export interface AutoGenerateResult {
  billingMonth: string;
  dryRun: boolean;
  createdCount: number;
  skippedCount: number;
  graceDaysApplied: number;
  createdInvoiceNumbers: string[];
}

interface SuperadminBillingInvoicesAutoGenerateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRun: (params: { billingMonth: string; dryRun: boolean }) => Promise<AutoGenerateResult>;
  isSubmitting?: boolean;
}

export default function SuperadminBillingInvoicesAutoGenerateModal({
  isOpen, onClose, onRun, isSubmitting = false,
}: SuperadminBillingInvoicesAutoGenerateModalProps) {
  const tCopy = useTranslations('SUPERADMIN_BILLING');
  const confirm = useSuperadminBillingInvoicesConfirm();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [mounted, setMounted] = useState(false);
  const istMonthNow = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date()).slice(0, 7);
  const [billingMonth, setBillingMonth] = useState(istMonthNow);
  const [result, setResult] = useState<AutoGenerateResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => {
    if (!isOpen) return;
    setResult(null);
    setErrorMsg(null);
    setBillingMonth(istMonthNow());
  }, [isOpen]);

  useModalScrollLock(Boolean(isOpen && mounted));
  useSuperadminBillingInvoicesModalA11y({
    isOpen: Boolean(isOpen && mounted),
    isDirty: false,
    containerRef: dialogRef,
    onRequestClose: onClose,
  });

  if (!isOpen || !mounted) return null;

  const executeJob = async (dryRun: boolean) => {
    setErrorMsg(null);
    const parsed = SUPERADMIN_AUTO_GENERATE_SCHEMA.safeParse({ billingMonth });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? tCopy('INVOICES.AUTO_GEN_MONTH_INVALID'));
      document.getElementById('auto-generate-month')?.focus();
      return;
    }
    if (!dryRun) {
      const ok = await confirm(tCopy('INVOICES.AUTO_GEN_CONFIRM_MSG', { month: parsed.data.billingMonth }), {
        title: tCopy('INVOICES.AUTO_GEN_TITLE'),
        confirmLabel: tCopy('INVOICES.AUTO_GEN_RUN_BTN'),
      });
      if (!ok) return;
    }
    try {
      const res = await onRun({ billingMonth: parsed.data.billingMonth, dryRun });
      setResult(res);
    } catch (err) {
      setErrorMsg(`${tCopy('INVOICES.AUTO_GEN_ERROR')}${formatBillingInvoicesErrorTag(err)}`);
    }
  };

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auto-generate-modal-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-md"
      onClick={() => { if (!isSubmitting) onClose(); }}
    >
      <div
        ref={dialogRef}
        className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-overlay p-5 sm:p-6 shadow-dialog text-text-primary space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <Play className="text-success-text shrink-0" size={20} aria-hidden="true" />
            <div>
              <h2 id="auto-generate-modal-title" className="text-base font-bold text-text-primary">{tCopy('INVOICES.AUTO_GEN_TITLE')}</h2>
              <p className="text-xs text-text-secondary">{tCopy('INVOICES.AUTO_GEN_SUBTITLE')}</p>
            </div>
          </div>
          <button type="button" disabled={isSubmitting} onClick={onClose} aria-label={tCopy('INVOICES.AUTO_GEN_CLOSE_ARIA')} className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer disabled:opacity-50">
            <X size={18} />
          </button>
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-border bg-info-bg p-3 text-xs text-info-text">
          <Info size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
          <span>{tCopy('INVOICES.AUTO_GEN_HONEST_NOTE')}</span>
        </div>

        <div className="space-y-2 text-xs">
          <label htmlFor="auto-generate-month" className="block font-semibold text-text-secondary">{tCopy('INVOICES.AUTO_GEN_MONTH_LABEL')}</label>
          <input id="auto-generate-month" type="month" value={billingMonth} onChange={(e) => { setBillingMonth(e.target.value); setResult(null); setErrorMsg(null); }} className="w-full min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-text-primary font-mono focus:outline-none focus:ring-2 focus:ring-focus-ring" />
        </div>

        {errorMsg && <div className="rounded-xl border border-border bg-danger-bg p-3 text-xs text-danger-text" role="alert">{errorMsg}</div>}

        {result && (
          <div className="rounded-xl border border-border bg-success-bg p-3.5 space-y-2 text-xs text-text-primary" role="status">
            <div className="flex items-center gap-2 font-bold text-success-text">
              <CheckCircle2 size={16} aria-hidden="true" />
              <span>{result.dryRun ? tCopy('INVOICES.AUTO_GEN_PREVIEW_DONE', { month: result.billingMonth }) : tCopy('INVOICES.AUTO_GEN_RUN_DONE', { month: result.billingMonth })}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1">
              <div className="rounded-lg bg-card border border-border p-2"><span className="block text-text-secondary">{tCopy('INVOICES.AUTO_GEN_CREATED')}</span><span className="font-mono text-sm font-bold text-success-text">{result.createdCount}</span></div>
              <div className="rounded-lg bg-card border border-border p-2"><span className="block text-text-secondary">{tCopy('INVOICES.AUTO_GEN_SKIPPED')}</span><span className="font-mono text-sm font-bold text-warning-text">{result.skippedCount}</span></div>
              <div className="rounded-lg bg-card border border-border p-2"><span className="block text-text-secondary">{tCopy('INVOICES.AUTO_GEN_GRACE')}</span><span className="font-mono text-sm font-bold text-info-text">{result.graceDaysApplied}d</span></div>
            </div>
            {result.createdInvoiceNumbers.length > 0 && (
              <div className="text-xs text-text-secondary font-mono break-all pt-1">
                {result.createdInvoiceNumbers.join(', ')}
              </div>
            )}
          </div>
        )}

        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 pt-3 border-t border-border">
          <button type="button" disabled={isSubmitting} onClick={onClose} className="min-h-11 px-4 py-2 rounded-xl border border-border bg-input text-text-primary hover:bg-surface-hover text-xs font-semibold cursor-pointer disabled:opacity-50">{tCopy('COPY.CANCEL')}</button>
          <button type="button" disabled={isSubmitting} onClick={() => { void executeJob(true); }} className="min-h-11 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-border bg-primary-subtle text-primary-text hover:bg-surface-hover text-xs font-semibold cursor-pointer disabled:opacity-50" data-testid="superadmin_billing_invoices-auto-gen-preview">
            <Search size={14} aria-hidden="true" /><span>{tCopy('INVOICES.AUTO_GEN_PREVIEW_BTN')}</span>
          </button>
          <button type="button" disabled={isSubmitting} onClick={() => { void executeJob(false); }} className="min-h-11 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary hover:bg-primary-hover text-xs font-bold cursor-pointer disabled:opacity-50" data-testid="superadmin_billing_invoices-auto-gen-run">
            <Play size={14} aria-hidden="true" /><span>{isSubmitting ? tCopy('INVOICES.AUTO_GEN_RUNNING') : tCopy('INVOICES.AUTO_GEN_RUN_BTN')}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
