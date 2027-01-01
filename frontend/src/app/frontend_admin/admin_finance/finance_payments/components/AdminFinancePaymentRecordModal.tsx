'use client';
// RESPONSIBILITY: Accessible modal to record a manual fee payment (POST /api/v1/admin/finance/payments).

import { createAdminFinancePayment } from '@/app/frontend_admin/admin_finance/finance_payments/api/admin_finance_payments_api';
import { ADMIN_FINANCE_PAYMENTS_API } from '@/app/frontend_admin/admin_finance/finance_payments/config/admin_finance_payments.url_config';
import { resolveAdminFinancePaymentsErrorMessage } from '@/app/frontend_admin/admin_finance/finance_payments/utils/resolveAdminFinancePaymentsErrorMessage';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { SearchableCombobox } from '@/components/ui/combobox/SearchableCombobox';
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { CORE_CURRENCY_OPTIONS, hasCoreCurrencyOption } from '@/lib/currency_options';
import { toast } from '@/lib/toast';
import { CreditCard, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState, type FormEvent } from 'react';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const toToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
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

export function AdminFinancePaymentRecordModal({ isOpen, defaultBranchId, branches, onClose, onSuccess }: Props) {
  const t = useTranslations('ADMIN_FINANCE_LEDGER_PAGES');
  const tl = (key: string, fallback: string) => (typeof t.has === 'function' && t.has(key) ? t(key) : fallback);
  const [branchId, setBranchId] = useState(defaultBranchId ?? branches[0]?.id ?? '');
  const [memberId, setMemberId] = useState('');
  const [selectedMemberCache, setSelectedMemberCache] = useState<{ id: string; name: string; smartId: string | null } | null>(null);
  const [memberSearch, setMemberSearch] = useState('');
  const [debouncedMemberSearch, setDebouncedMemberSearch] = useState('');
  const [memberOptions, setMemberOptions] = useState<Array<{ id: string; name: string; smartId: string | null }>>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [paymentDate, setPaymentDate] = useState(toToday);
  const [amount, setAmount] = useState('');
  const [lateFee, setLateFee] = useState('0');
  const [currency, setCurrency] = useState('INR');
  const [mode, setMode] = useState<'CASH' | 'UPI' | 'CARD' | 'BANK'>('UPI');
  const [txnId, setTxnId] = useState('');
  const [remark, setRemark] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const intentKeyRef = useRef<{ sig: string; key: string } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setBranchId(defaultBranchId && defaultBranchId.toUpperCase() !== 'ALL' ? defaultBranchId : (branches[0]?.id ?? ''));
      setMemberId(''); setSelectedMemberCache(null); setMemberSearch(''); setDebouncedMemberSearch(''); setPaymentDate(toToday()); setAmount(''); setLateFee('0'); setCurrency('INR'); setMode('UPI'); setTxnId(''); setRemark(''); setError(null); intentKeyRef.current = null;
    }
  }, [isOpen, defaultBranchId, branches]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => setDebouncedMemberSearch(memberSearch.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [isOpen, memberSearch]);

  useEffect(() => {
    if (!isOpen || !UUID_RE.test(branchId.trim())) { setMemberOptions([]); return; }
    let cancelled = false;
    setLoadingMembers(true);
    const qs = new URLSearchParams({ branchId: branchId.trim() });
    if (debouncedMemberSearch) qs.set('search', debouncedMemberSearch);
    void apiFetch<Array<{ id: string; name: string; smartId: string | null }>>(
      `${ADMIN_FINANCE_PAYMENTS_API.MEMBER_OPTIONS}?${qs.toString()}`,
      { method: 'GET' },
    ).then((res) => {
      if (!cancelled && res.success && Array.isArray(res.data)) setMemberOptions(res.data);
    }).finally(() => { if (!cancelled) setLoadingMembers(false); });
    return () => { cancelled = true; };
  }, [isOpen, branchId, debouncedMemberSearch]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!UUID_RE.test(branchId.trim())) { setError(tl('PAY_ERR_BRANCH', 'Please select a valid branch.')); return; }
    if (!UUID_RE.test(memberId.trim())) { setError(tl('PAY_ERR_MEMBER_UUID', 'Enter a valid Member UUID.')); return; }
    const amountMinor = toMinor(amount, currency);
    const lateFeeMinor = toMinor(lateFee || '0', currency);
    if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) { setError(tl('PAY_ERR_AMOUNT', 'Amount must be greater than zero.')); return; }
    if (!Number.isSafeInteger(lateFeeMinor) || lateFeeMinor < 0) { setError(tl('PAY_ERR_LATE_FEE', 'Late fee cannot be negative.')); return; }
    setError(null);
    const payload = {
      branchId: branchId.trim(), memberId: memberId.trim(), paymentDate, amountMinor, lateFeeMinor, currency, mode,
      ...(txnId.trim() ? { txnId: txnId.trim() } : {}),
      ...(remark.trim() ? { remark: remark.trim() } : {}),
    };
    const sig = JSON.stringify(payload);
    if (intentKeyRef.current?.sig !== sig) intentKeyRef.current = { sig, key: createIdempotencyKey() };
    setIsSaving(true);
    try {
      await createAdminFinancePayment(payload, intentKeyRef.current.key);
      intentKeyRef.current = null;
      toast.success(tl('PAY_CREATED_TOAST', 'Payment recorded and posted to ledger.'), { id: 'admin-finance-payment-created' });
      onSuccess();
      onClose();
    } catch (err) {
      setError(
        resolveAdminFinancePaymentsErrorMessage(err, {
          network: t('PAYMENT_ERROR_NETWORK'),
          timeout: t('PAYMENT_ERROR_TIMEOUT'),
          generic: t('PAYMENT_ERROR_GENERIC'),
        }),
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(next) => { if (!next && !isSaving) onClose(); }}>
      <DialogContent className="w-full max-w-lg rounded-2xl border border-border bg-overlay p-6 shadow-dialog">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <CreditCard size={18} className="text-success-text" aria-hidden="true" />
            <DialogTitle className="text-base font-bold text-text-primary">{tl('PAY_MODAL_TITLE', 'Record Fee Payment')}</DialogTitle>
          </div>
          <button type="button" disabled={isSaving} onClick={onClose} aria-label={tl('CLOSE_MODAL', 'Close modal')} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"><X size={18} aria-hidden="true" /></button>
        </div>
        <form onSubmit={(e) => void handleSubmit(e)} noValidate className="mt-4 space-y-3 text-xs">
          {error && <p role="alert" className="rounded-lg border border-danger bg-danger-bg p-2.5 text-danger-text font-semibold">{error}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label htmlFor="pay-branch" className="admin-label">{t('COL_BRANCH')} *</label><select id="pay-branch" value={branchId} onChange={(e) => setBranchId(e.target.value)} className="admin-input min-h-11" required>{branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
            <div>
              <label htmlFor="pay-member" className="admin-label">{tl('PAY_MEMBER_LABEL', 'Student / Member')} *</label>
              <SearchableCombobox
                id="pay-member"
                value={memberId}
                disabled={isSaving}
                search={memberSearch}
                onSearchChange={setMemberSearch}
                onChange={(val) => {
                  setMemberId(val);
                  setSelectedMemberCache(memberOptions.find((m) => m.id === val) ?? null);
                }}
                placeholder={loadingMembers ? 'Loading students...' : 'Select student...'}
                searchPlaceholder="Search name or Smart ID..."
                options={(selectedMemberCache && !memberOptions.some((m) => m.id === selectedMemberCache.id) ? [selectedMemberCache, ...memberOptions] : memberOptions).map((m) => ({
                  value: m.id,
                  label: `${m.name}${m.smartId ? ` (${m.smartId})` : ''}`,
                }))}
                countLabel="students"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div><label htmlFor="pay-amount" className="admin-label">{t('AMOUNT')} ({currency}) *</label><input id="pay-amount" type="number" step="0.01" min="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className="admin-input font-mono min-h-11" required /></div>
            <div><label htmlFor="pay-late" className="admin-label">{t('LATE_FEE')}</label><input id="pay-late" type="number" step="0.01" min="0" value={lateFee} onChange={(e) => setLateFee(e.target.value)} className="admin-input font-mono min-h-11" /></div>
            <div><label htmlFor="pay-currency" className="admin-label">{t('CSV_CURRENCY')}</label><select id="pay-currency" value={currency} onChange={(e) => setCurrency(e.target.value.toUpperCase())} className="admin-input font-mono min-h-11 cursor-pointer">{CORE_CURRENCY_OPTIONS.map((opt) => (<option key={opt.code} value={opt.code}>{opt.label}</option>))}{currency && !hasCoreCurrencyOption(currency) && (<option value={currency}>{currency}</option>)}</select></div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label htmlFor="pay-date" className="admin-label">{tl('PAY_DATE_LABEL', 'Payment Date')} *</label><input id="pay-date" type="date" max={toToday()} value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} className="admin-input min-h-11" required /></div>
            <div><label htmlFor="pay-mode" className="admin-label">{tl('PAY_MODE_LABEL', 'Payment Mode')} *</label><select id="pay-mode" value={mode} onChange={(e) => setMode(e.target.value as 'CASH' | 'UPI' | 'CARD' | 'BANK')} className="admin-input min-h-11"><option value="UPI">{t('UPI')}</option><option value="CASH">{t('CASH')}</option><option value="CARD">{t('CARD')}</option><option value="BANK">{t('BANK_TRANSFER')}</option></select></div>
          </div>
          <div><label htmlFor="pay-txn" className="admin-label">{tl('PAY_TXN_LABEL', 'UTR / Transaction ID (Optional)')}</label><input id="pay-txn" value={txnId} onChange={(e) => setTxnId(e.target.value)} maxLength={120} className="admin-input font-mono min-h-11" /></div>
          <div><label htmlFor="pay-remark" className="admin-label">{tl('PAY_REMARK_OPT_LABEL', 'Remark (Optional)')}</label><input id="pay-remark" value={remark} onChange={(e) => setRemark(e.target.value)} maxLength={255} className="admin-input min-h-11" /></div>
          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <button type="button" disabled={isSaving} onClick={onClose} className="admin-btn-ghost min-h-11">{tl('CANCEL_BTN', 'Cancel')}</button>
            <button type="submit" disabled={isSaving} className="admin-btn-primary min-h-11 disabled:opacity-50">{isSaving ? tl('PAY_RECORDING', 'Recording...') : tl('PAY_RECORD_BTN', 'Record Payment')}</button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
