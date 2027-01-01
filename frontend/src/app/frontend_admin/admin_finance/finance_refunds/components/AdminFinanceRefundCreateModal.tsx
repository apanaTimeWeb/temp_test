'use client';
// RESPONSIBILITY: Accessible modal to create a refund claim (POST /api/v1/admin/finance/refunds).

import { createAdminFinanceRefund } from '@/app/frontend_admin/admin_finance/finance_refunds/api/admin_finance_refunds_api';
import { resolveAdminFinanceRefundsErrorMessage } from '@/app/frontend_admin/admin_finance/finance_refunds/utils/resolveAdminFinanceRefundsErrorMessage';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { SearchableCombobox } from '@/components/ui/combobox/SearchableCombobox';
import { apiFetch, createIdempotencyKey } from '@/lib/api';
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
  const [selectedMember, setSelectedMember] = useState<{ id: string; name: string; smartId: string | null } | null>(null);
  const [memberSearch, setMemberSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [memberOptions, setMemberOptions] = useState<Array<{ id: string; name: string; smartId: string | null }>>([]);
  const [paymentOptions, setPaymentOptions] = useState<Array<{ id: string; label: string }>>([]);
  const [depositOptions, setDepositOptions] = useState<Array<{ id: string; label: string }>>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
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
      setMemberId(''); setSelectedMember(null); setMemberSearch(''); setDebouncedSearch(''); setPaymentOptions([]); setDepositOptions([]);
      setPaymentId(''); setSecurityDepositId(''); setRefundAmount(''); setCurrency('INR'); setReason(''); setError(null); intentKeyRef.current = null;
    }
  }, [isOpen, defaultBranchId, branches]);

  useEffect(() => {
    if (!isOpen) return;
    const tmr = window.setTimeout(() => setDebouncedSearch(memberSearch.trim()), 300);
    return () => window.clearTimeout(tmr);
  }, [isOpen, memberSearch]);

  useEffect(() => {
    if (!isOpen || !UUID_RE.test(branchId.trim())) { setMemberOptions([]); return; }
    let cancelled = false;
    setLoadingMembers(true);
    const qs = new URLSearchParams({ branchId: branchId.trim() });
    if (debouncedSearch) qs.set('search', debouncedSearch);
    void apiFetch<Array<{ id: string; name: string; smartId: string | null }>>(`/api/v1/admin/finance/payments/member-options?${qs.toString()}`, { method: 'GET' })
      .then((res) => { if (!cancelled && res.success && Array.isArray(res.data)) setMemberOptions(res.data); })
      .finally(() => { if (!cancelled) setLoadingMembers(false); });
    return () => { cancelled = true; };
  }, [isOpen, branchId, debouncedSearch]);

  useEffect(() => {
    if (!isOpen || !UUID_RE.test(branchId.trim()) || !UUID_RE.test(memberId.trim())) { setPaymentOptions([]); setDepositOptions([]); return; }
    let cancelled = false;
    const smart = selectedMember?.smartId?.trim() || selectedMember?.name?.trim() || '';
    const pQs = new URLSearchParams({ branchId: branchId.trim(), limit: '50' });
    if (smart) pQs.set('search', smart);
    void apiFetch<Array<{ id?: string; memberId?: string; receiptNumber?: string; amount?: number; amountMinor?: number; currency?: string; currencyCode?: string; status?: string }>>(`/api/v1/admin/finance/payments?${pQs.toString()}`, { method: 'GET' })
      .then((res) => {
        if (cancelled || !res.success || !Array.isArray(res.data)) return;
        const rows = res.data.filter((p) => (!p.memberId || p.memberId === memberId) && String(p.status ?? '').toUpperCase() !== 'REVERSED' && p.id);
        setPaymentOptions(rows.map((p) => ({
          id: String(p.id),
          label: `${p.receiptNumber || String(p.id).slice(0, 8)} · ${p.currencyCode ?? p.currency ?? 'INR'} ${typeof p.amount === 'number' ? p.amount : (typeof p.amountMinor === 'number' ? (p.amountMinor / 100).toFixed(2) : '')}`,
        })));
      }).catch(() => { if (!cancelled) setPaymentOptions([]); });
    const dQs = new URLSearchParams({ branchId: branchId.trim(), limit: '100' });
    void apiFetch<Array<{ id?: string; memberId?: string; depositAmountMinor?: number; amountMinor?: number; depositAmount?: number; currency?: string; status?: string }>>(`/api/v1/admin/finance/security-deposits?${dQs.toString()}`, { method: 'GET' })
      .then((res) => {
        if (cancelled || !res.success || !Array.isArray(res.data)) return;
        const rows = res.data.filter((d) => (!d.memberId || d.memberId === memberId) && String(d.status ?? '').toUpperCase() === 'HELD' && d.id);
        setDepositOptions(rows.map((d) => ({
          id: String(d.id),
          label: `Deposit ${String(d.id).slice(0, 8)} · ${d.currency ?? 'INR'} ${typeof d.depositAmount === 'number' ? d.depositAmount : ((d.depositAmountMinor ?? d.amountMinor ?? 0) / 100).toFixed(2)}`,
        })));
      }).catch(() => { if (!cancelled) setDepositOptions([]); });
    return () => { cancelled = true; };
  }, [isOpen, branchId, memberId, selectedMember]);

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
            <div>
              <label htmlFor="ref-member" className="admin-label">{tl('REF_MEMBER_LABEL', 'Student / Member')} *</label>
              <SearchableCombobox
                id="ref-member"
                value={memberId}
                search={memberSearch}
                onSearchChange={setMemberSearch}
                onChange={(val) => {
                  setMemberId(val);
                  setPaymentId(''); setSecurityDepositId('');
                  setSelectedMember(memberOptions.find((m) => m.id === val) ?? null);
                }}
                options={(selectedMember && !memberOptions.some((m) => m.id === selectedMember.id) ? [selectedMember, ...memberOptions] : memberOptions).map((m) => ({
                  value: m.id,
                  label: `${m.name}${m.smartId ? ` (${m.smartId})` : ''}`,
                }))}
                placeholder={loadingMembers ? 'Loading students...' : 'Select student...'}
                searchPlaceholder="Search student name or Smart ID..."
                countLabel="students"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ref-payment" className="admin-label">{tl('REF_PAYMENT_LABEL', 'Payment (Fee Refund)')}</label>
              <SearchableCombobox
                id="ref-payment"
                value={paymentId}
                onChange={setPaymentId}
                options={paymentOptions.map((p) => ({ value: p.id, label: p.label }))}
                placeholder={memberId ? (paymentOptions.length > 0 ? 'Select payment (optional)...' : 'No active payments found') : 'Select student first'}
                searchPlaceholder="Filter receipt..."
                clearable={true}
                countLabel="payments"
              />
            </div>
            <div>
              <label htmlFor="ref-deposit" className="admin-label">{tl('REF_DEPOSIT_LABEL', 'Deposit (Deposit Refund)')}</label>
              <SearchableCombobox
                id="ref-deposit"
                value={securityDepositId}
                onChange={setSecurityDepositId}
                options={depositOptions.map((d) => ({ value: d.id, label: d.label }))}
                placeholder={memberId ? (depositOptions.length > 0 ? 'Select deposit (optional)...' : 'No held deposits found') : 'Select student first'}
                searchPlaceholder="Filter deposit..."
                clearable={true}
                countLabel="deposits"
              />
            </div>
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
