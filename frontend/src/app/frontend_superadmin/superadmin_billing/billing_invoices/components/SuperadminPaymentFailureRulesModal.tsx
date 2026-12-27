'use client';

// RESPONSIBILITY: Display automated payment failure conditions and persist grace/retry policy with Zod validation, focus trap, dirty guard, and retry-safe idempotency.
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslations } from 'next-intl';
import { ShieldAlert, ShieldCheck, RefreshCw, X, Database, Download, Lock, Check } from 'lucide-react';
import { toast } from 'sonner';
import { useSuperadminPaymentFailurePolicy } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/hooks/useSuperadminPaymentFailurePolicy';
import { useSuperadminBillingInvoicesConfirm } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/hooks/useSuperadminBillingInvoicesConfirm';
import { useSuperadminBillingInvoicesModalA11y } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/hooks/useSuperadminBillingInvoicesModalA11y';
import { SUPERADMIN_FAILURE_POLICY_SCHEMA } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/schemas/superadmin_billing_invoices.schema';
import { useModalScrollLock } from '@/lib/useModalScrollLock';

interface SuperadminPaymentFailureRulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SuperadminPaymentFailureRulesModal({ isOpen, onClose }: SuperadminPaymentFailureRulesModalProps) {
  const tCopy = useTranslations('SUPERADMIN_BILLING');
  const confirm = useSuperadminBillingInvoicesConfirm();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [mounted, setMounted] = useState(false);
  const [graceDaysInput, setGraceDaysInput] = useState('7');
  const [maxRetriesInput, setMaxRetriesInput] = useState('3');
  const [initialPolicy, setInitialPolicy] = useState({ graceDays: 7, maxRetries: 3 });

  const { policy, refetchPolicy, isFetchingPolicy, savePolicy, resetSaveIntent, isSavingPolicy } =
    useSuperadminPaymentFailurePolicy(Boolean(isOpen && mounted));

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => { if (isOpen) resetSaveIntent(); }, [isOpen, resetSaveIntent]);
  useEffect(() => {
    if (!policy) return;
    setGraceDaysInput(String(policy.graceDays));
    setMaxRetriesInput(String(policy.maxRetries));
    setInitialPolicy({ graceDays: policy.graceDays, maxRetries: policy.maxRetries });
  }, [policy]);

  const graceDays = graceDaysInput === '' ? NaN : Number(graceDaysInput);
  const maxRetries = maxRetriesInput === '' ? NaN : Number(maxRetriesInput);
  const displayGraceDays = Number.isFinite(graceDays) ? graceDays : initialPolicy.graceDays;
  const displayMaxRetries = Number.isFinite(maxRetries) ? maxRetries : initialPolicy.maxRetries;
  const isDirty = graceDaysInput !== String(initialPolicy.graceDays) || maxRetriesInput !== String(initialPolicy.maxRetries);

  const requestClose = useCallback(async () => {
    if (isDirty) {
      const ok = await confirm(tCopy('COPY.UNSAVED_CHANGES_WARNING'), { destructive: true });
      if (!ok) return;
    }
    onClose();
  }, [isDirty, confirm, tCopy, onClose]);

  useModalScrollLock(Boolean(isOpen && mounted));
  useSuperadminBillingInvoicesModalA11y({
    isOpen: Boolean(isOpen && mounted),
    isDirty,
    containerRef: dialogRef,
    onRequestClose: () => { void requestClose(); },
  });

  if (!isOpen || !mounted) return null;

  const handleSyncPolicy = async () => {
    const result = await refetchPolicy();
    if (result.isError) {
      toast.error(tCopy('INVOICES.POLICY_SYNC_ERROR'), {
        id: 'superadmin:billing_invoices:webhook-reverify',
      });
      return;
    }
    toast.success(tCopy('INVOICES.POLICY_SYNC_OK'), { id: 'superadmin:billing_invoices:webhook-reverify' });
  };

  const handleValidateBounds = () => {
    const parsed = SUPERADMIN_FAILURE_POLICY_SCHEMA.safeParse({ graceDays, maxRetries });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? tCopy('INVOICES.POLICY_INVALID'), {
        id: 'superadmin:billing_invoices:idempotency-check',
      });
      return;
    }
    toast.info(tCopy('INVOICES.POLICY_VALID', { graceDays, maxRetries }), {
      id: 'superadmin:billing_invoices:idempotency-check',
    });
  };

  const conditions = [
    { key: 'offline', condition: tCopy('INVOICES.POLICY_COND_1_TITLE'), behavior: tCopy('INVOICES.POLICY_COND_1_DESC'), status: tCopy('INVOICES.POLICY_BADGE_MANUAL'), badge: 'bg-success-bg text-success-text border-border' },
    { key: 'pending', condition: tCopy('INVOICES.POLICY_COND_2_TITLE'), behavior: tCopy('INVOICES.POLICY_COND_2_DESC'), status: tCopy('INVOICES.STATUS_PENDING'), badge: 'bg-warning-bg text-warning-text border-border' },
    { key: 'grace', condition: tCopy('INVOICES.POLICY_COND_3_TITLE'), behavior: tCopy('INVOICES.POLICY_COND_3_DESC', { graceDays: displayGraceDays }), status: tCopy('INVOICES.POLICY_BADGE_ACTIVE_RULE'), badge: 'bg-info-bg text-info-text border-border' },
    { key: 'retry', condition: tCopy('INVOICES.POLICY_COND_4_TITLE'), behavior: tCopy('INVOICES.POLICY_COND_4_DESC', { maxRetries: displayMaxRetries }), status: tCopy('INVOICES.POLICY_BADGE_POLICY_ONLY'), badge: 'bg-warning-bg text-warning-text border-border' },
    { key: 'dedupe', condition: tCopy('INVOICES.POLICY_COND_5_TITLE'), behavior: tCopy('INVOICES.POLICY_COND_5_DESC'), status: tCopy('INVOICES.POLICY_BADGE_PROTECTED'), badge: 'bg-primary-subtle text-primary-text border-border' },
    { key: 'suspend', condition: tCopy('INVOICES.POLICY_COND_6_TITLE'), behavior: tCopy('INVOICES.POLICY_COND_6_DESC'), status: tCopy('INVOICES.POLICY_BADGE_MANUAL'), badge: 'bg-danger-bg text-danger-text border-border' },
    { key: 'credit', condition: tCopy('INVOICES.POLICY_COND_7_TITLE'), behavior: tCopy('INVOICES.POLICY_COND_7_DESC'), status: tCopy('INVOICES.POLICY_BADGE_ACTIVE_RULE'), badge: 'bg-purple-bg text-purple-text border-border' },
  ];

  const modalContent = (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4 overflow-y-auto" onClick={() => { void requestClose(); }}>
      <div
        ref={dialogRef}
        className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl border border-border bg-overlay p-5 sm:p-6 shadow-dialog space-y-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-failure-rules-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div className="flex items-center gap-2">
            <ShieldAlert size={20} className="text-warning-text shrink-0" aria-hidden="true" />
            <div>
              <h2 id="payment-failure-rules-title" className="text-base sm:text-lg font-bold text-text-primary">{tCopy('INVOICES.POLICY_TITLE')}</h2>
              <p className="text-xs text-text-secondary">{tCopy('INVOICES.POLICY_SUBTITLE')}</p>
            </div>
          </div>
          <button type="button" onClick={() => { void requestClose(); }} className="inline-flex min-h-11 min-w-11 items-center justify-center text-text-secondary hover:text-text-primary rounded-lg hover:bg-surface-hover motion-safe:transition-colors cursor-pointer" aria-label={tCopy('INVOICES.POLICY_CLOSE_ARIA')}>
            <X size={18} />
          </button>
        </div>

        <div className="rounded-xl border border-border bg-success-bg p-4 space-y-2">
          <div className="flex items-center gap-2 text-success-text font-bold text-sm">
            <ShieldCheck size={18} aria-hidden="true" />
            <span>{tCopy('INVOICES.POLICY_SAFETY_TITLE')}</span>
          </div>
          <p className="text-xs text-text-primary leading-relaxed">
            {tCopy('INVOICES.POLICY_SAFETY_BODY', { graceDays: displayGraceDays })}
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-success-text font-medium">
            <span className="inline-flex items-center gap-1 bg-card px-2 py-0.5 rounded border border-border"><Database size={11} aria-hidden="true" /> {tCopy('INVOICES.POLICY_BADGE_RECORDS')}</span>
            <span className="inline-flex items-center gap-1 bg-card px-2 py-0.5 rounded border border-border"><Download size={11} aria-hidden="true" /> {tCopy('INVOICES.POLICY_BADGE_EXPORT')}</span>
            <span className="inline-flex items-center gap-1 bg-card px-2 py-0.5 rounded border border-border"><Lock size={11} aria-hidden="true" /> {tCopy('INVOICES.POLICY_BADGE_READONLY')}</span>
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-primary-text">{tCopy('INVOICES.POLICY_CONDITIONS_HEADING')}</h3>
          <div className="divide-y divide-border rounded-xl border border-border bg-input overflow-hidden text-xs">
            {conditions.map((item) => (
              <div key={item.key} className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-text-primary">{item.condition}</span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${item.badge}`}>{item.status}</span>
                  </div>
                  <p className="text-text-secondary text-xs">{item.behavior}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-2 border-t border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            <div className="flex items-center gap-1.5">
              <label htmlFor="failure-policy-grace-days" className="text-text-secondary font-medium">{tCopy('INVOICES.POLICY_GRACE_LABEL')}</label>
              <input id="failure-policy-grace-days" type="text" inputMode="numeric" value={graceDaysInput} onChange={(e) => setGraceDaysInput(e.target.value.replace(/[^0-9]/g, ''))} className="w-16 min-h-11 rounded-lg border border-border bg-input px-2 py-1 text-text-primary font-bold text-center focus:outline-none focus:ring-2 focus:ring-focus-ring" />
              <span className="text-text-secondary">{tCopy('INVOICES.POLICY_DAYS')}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <label htmlFor="failure-policy-max-retries" className="text-text-secondary font-medium">{tCopy('INVOICES.POLICY_RETRIES_LABEL')}</label>
              <input id="failure-policy-max-retries" type="text" inputMode="numeric" value={maxRetriesInput} onChange={(e) => setMaxRetriesInput(e.target.value.replace(/[^0-9]/g, ''))} className="w-14 min-h-11 rounded-lg border border-border bg-input px-2 py-1 text-text-primary font-bold text-center focus:outline-none focus:ring-2 focus:ring-focus-ring" />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
            <button type="button" disabled={isFetchingPolicy} onClick={() => void handleSyncPolicy()} className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-primary-subtle text-primary-text hover:bg-surface-hover font-semibold motion-safe:active:scale-95 cursor-pointer disabled:opacity-50 motion-safe:transition-all">
              <RefreshCw size={12} className={isFetchingPolicy ? 'motion-safe:animate-spin' : ''} aria-hidden="true" />
              <span>{isFetchingPolicy ? tCopy('INVOICES.POLICY_SYNCING') : tCopy('INVOICES.POLICY_SYNC_BTN')}</span>
            </button>
            <button type="button" onClick={handleValidateBounds} className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-success-bg text-success-text hover:opacity-90 font-semibold motion-safe:active:scale-95 cursor-pointer disabled:opacity-50 motion-safe:transition-all">
              <Check size={12} aria-hidden="true" />
              <span>{tCopy('INVOICES.POLICY_VALIDATE_BTN')}</span>
            </button>
            <button
              type="button"
              disabled={isSavingPolicy}
              onClick={async () => {
                const parsed = SUPERADMIN_FAILURE_POLICY_SCHEMA.safeParse({ graceDays, maxRetries });
                if (!parsed.success) {
                  toast.error(parsed.error.issues[0]?.message ?? tCopy('INVOICES.POLICY_INVALID'), {
                    id: 'superadmin:billing_invoices:idempotency-check',
                  });
                  return;
                }
                try {
                  await savePolicy(parsed.data);
                  setGraceDaysInput(String(parsed.data.graceDays));
                  setMaxRetriesInput(String(parsed.data.maxRetries));
                  setInitialPolicy(parsed.data);
                  onClose();
                } catch {
                  // Error toast handled in hook onError; keep same idempotency key for retry.
                }
              }}
              className="min-h-11 px-3.5 py-1.5 rounded-xl bg-primary text-on-primary font-semibold hover:bg-primary-hover motion-safe:transition-colors cursor-pointer disabled:opacity-50"
            >
              {isSavingPolicy ? tCopy('INVOICES.POLICY_SAVING') : tCopy('INVOICES.POLICY_SAVE_BTN')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
