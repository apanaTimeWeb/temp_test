'use client';
// RESPONSIBILITY: Accessible modal to create a refund claim (POST /api/v1/admin/finance/refunds).

import { createAdminFinanceRefund } from '@/app/frontend_admin/admin_finance/finance_refunds/api/admin_finance_refunds_api';
import { resolveAdminFinanceRefundsErrorMessage } from '@/app/frontend_admin/admin_finance/finance_refunds/utils/resolveAdminFinanceRefundsErrorMessage';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { createIdempotencyKey } from '@/lib/api';
import { CORE_CURRENCY_OPTIONS, hasCoreCurrencyOption } from '@/lib/currency_options';
import { toast } from '@/lib/toast';
import { RotateCcw, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState, type FormEvent } from 'react';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const toMinor = (major: string, currency: string) => {
  const num = Number(major);
  if (!Number.isFinite(num) || num < 0) return NaN;
  const digits = new Intl.NumberFormat('en-US', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;
  return Math.round(num * 10 ** digits);
};

interface Props {
  isOpen: boolean;
  defaultBranchId?: string;
  branches: ReadonlyArray<{ id: string; name: string }>;
  onClose: () => void;
  onSuccess: () => void;
}

export function AdminFinanceRefundCreateModal({ isOpen, defaultBranchId, branches, onClose, onSuccess }: Props) {
  const t = useTranslations('ADMIN_FINANCE_LEDGER_PAGES');
  const tl = (k: string, f: string) => (typeof t.has === 'function' && t.has(k) ? t(k) : f);
  const [branchId, setBranchId] = useState(defaultBranchId ?? branches[0]?.id ?? '');
  const [memberId, setMemberId] = useState('');
  const [paymentId, setPaymentId] = useState('');
  const [securityDepositId, setSecurityDepositId] = useState('');
  const [refundAmount, setRefundAmount] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const intentKeyRef = useRef<{ sig: string; key: string } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setBranchId(defaultBranchId && defaultBranchId.toUpperCase() !== 'ALL' ? defaultBranchId : (branches[0]?.id ?? ''));
      setMemberId(''); setPaymentId(''); setSecurityDepositId(''); setRefundAmount(''); setCurrency('INR'); setReason(''); setError(null); intentKeyRef.current = null;
    }
  }, [isOpen, defaultBranchId, branches]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!UUID_RE.test(branchId.trim())) { setError(tl('REF_ERR_BRANCH', 'Please select a valid branch.')); return; }
    if (!UUID_RE.test(memberId.trim())) { setError(tl('REF_ERR_MEMBER_UUID', 'Enter a valid Member UUID.')); return; }
    if (paymentId.trim() && !UUID_RE.test(paymentId.trim())) { setError(tl('REF_ERR_PAYMENT_UUID', 'Payment UUID is invalid.')); return; }
    if (securityDepositId.trim() && !UUID_RE.test(securityDepositId.trim())) { setError(tl('REF_ERR_DEPOSIT_UUID', 'Security Deposit UUID is invalid.')); return; }
    const refundAmountMinor = toMinor(refundAmount, currency);
    if (!Number.isSafeInteger(refundAmountMinor) || refundAmountMinor <= 0) { setError(tl('REF_ERR_AMOUNT', 'Refund amount must be greater than zero.')); return; }
    if (reason.trim().length < 3) { setError(tl('REF_ERR_REASON', 'Reason must be at least 3 characters.')); return; }
    setError(null);
    const payload = {
      branchId: branchId.trim(), memberId: memberId.trim(), refundAmountMinor, currency, reason: reason.trim(),
      ...(paymentId.trim() ? { paymentId: paymentId.trim() } : {}),
      ...(securityDepositId.trim() ? { securityDepositId: securityDepositId.trim() } : {}),
    };
    const sig = JSON.stringify(payload);
    if (intentKeyRef.current?.sig !== sig) intentKeyRef.current = { sig, key: createIdempotencyKey() };
    setIsSaving(true);
    try {
      await createAdminFinanceRefund(payload, intentKeyRef.current.key);
      intentKeyRef.current = null;
      toast.success(tl('REF_CREATED_TOAST', 'Refund claim created.'), { id: 'admin-finance-refund-created' });
      onSuccess();
      onClose();
    } catch (err) {
      setError(resolveAdminFinanceRefundsErrorMessage(err, { network: t('REFUND_ERROR_NETWORK'), timeout: t('REFUND_ERROR_TIMEOUT'), generic: tl('REF_CREATE_FAILED', 'Failed to create refund claim.') }));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(next) => { if (!next && !isSaving) onClose(); }}>
      <DialogContent className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-border bg-overlay p-0 shadow-dialog">
        <div className="shrink-0 px-6 pt-5 pb-3 border-b border-border">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2"><RotateCcw size={18} className="text-warning-text" aria-hidden="true" /><DialogTitle className="text-base font-bold text-text-primary">{tl('REF_CREATE_MODAL_TITLE', 'Create Refund Claim')}</DialogTitle></div>
            <button type="button" disabled={isSaving} onClick={onClose} aria-label={tl('REF_CLOSE_MODAL', 'Close modal')} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"><X size={18} aria-hidden="true" /></button>
          </div>
          {error && <p role="alert" data-testid="admin-finance-refund-create-error" className="mt-3 rounded-lg border border-danger bg-danger-bg p-2.5 text-xs text-danger-text font-semibold">{error}</p>}
        </div>
        <form onSubmit={(e) => void handleSubmit(e)} noValidate className="flex-1 overflow-y-auto px-6 py-4 space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label htmlFor="ref-branch" className="admin-label">{t('COL_BRANCH')} *</label><select id="ref-branch" value={branchId} onChange={(e) => setBranchId(e.target.value)} className="admin-input min-h-11" required>{branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
            <div><label htmlFor="ref-member" className="admin-label">{tl('REF_MEMBER_UUID', 'Member UUID')} *</label><input id="ref-member" value={memberId} onChange={(e) => setMemberId(e.target.value)} maxLength={36} placeholder="xxxxxxxx-xxxx-..." className="admin-input font-mono min-h-11" required /></div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label htmlFor="ref-payment" className="admin-label">{tl('REF_PAYMENT_UUID', 'Payment UUID (Fee Refund)')}</label><input id="ref-payment" value={paymentId} onChange={(e) => setPaymentId(e.target.value)} maxLength={36} className="admin-input font-mono min-h-11" /></div>
            <div><label htmlFor="ref-deposit" className="admin-label">{tl('REF_DEPOSIT_UUID', 'Deposit UUID (Deposit Refund)')}</label><input id="ref-deposit" value={securityDepositId} onChange={(e) => setSecurityDepositId(e.target.value)} maxLength={36} className="admin-input font-mono min-h-11" /></div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label htmlFor="ref-amount" className="admin-label">{tl('REF_AMOUNT_LABEL', 'Refund Amount')} ({currency}) *</label><input id="ref-amount" type="number" step="0.01" min="0.01" value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} className="admin-input font-mono min-h-11" required /></div>
            <div><label htmlFor="ref-currency" className="admin-label">{t('CSV_CURRENCY')}</label><select id="ref-currency" value={currency} onChange={(e) => setCurrency(e.target.value.toUpperCase())} className="admin-input font-mono min-h-11 cursor-pointer">{CORE_CURRENCY_OPTIONS.map((opt) => (<option key={opt.code} value={opt.code}>{opt.label}</option>))}{currency && !hasCoreCurrencyOption(currency) && (<option value={currency}>{currency}</option>)}</select></div>
          </div>
          <div><label htmlFor="ref-reason" className="admin-label">{tl('REF_REASON_LABEL', 'Reason')} *</label><textarea id="ref-reason" rows={2} maxLength={255} value={reason} onChange={(e) => setReason(e.target.value)} className="admin-textarea" required /></div>
          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <button type="button" disabled={isSaving} onClick={onClose} className="admin-btn-ghost min-h-11">{tl('REF_CANCEL', 'Cancel')}</button>
            <button type="submit" disabled={isSaving} className="admin-btn-primary min-h-11 disabled:opacity-50">{isSaving ? tl('REF_CREATING', 'Creating...') : tl('REF_CREATE_BTN', 'Create Refund')}</button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
