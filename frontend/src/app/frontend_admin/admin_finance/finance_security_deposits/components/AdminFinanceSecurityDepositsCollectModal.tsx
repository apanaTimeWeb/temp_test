'use client';
// RESPONSIBILITY: Accessible modal to collect a new security deposit (POST /api/v1/admin/finance/security-deposits).

import { collectAdminSecurityDeposit } from '@/app/frontend_admin/admin_finance/finance_security_deposits/api/admin_finance_security_deposits.api';
import { AdminFinanceSecurityDepositsMemberCombobox } from '@/app/frontend_admin/admin_finance/finance_security_deposits/components/AdminFinanceSecurityDepositsMemberCombobox';
import type { AdminFinanceSecurityDepositMemberOption } from '@/app/frontend_admin/admin_finance/finance_security_deposits/types/AdminFinanceSecurityDepositsTypes';
import { resolveAdminFinanceSecurityDepositsErrorMessage } from '@/app/frontend_admin/admin_finance/finance_security_deposits/utils/resolveAdminFinanceSecurityDepositsErrorMessage';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { createIdempotencyKey } from '@/lib/api';
import { CORE_CURRENCY_OPTIONS, hasCoreCurrencyOption } from '@/lib/currency_options';
import { toast } from '@/lib/toast';
import { ShieldCheck, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState, type FormEvent } from 'react';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const toToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const toMinor = (major: string, currency: string) => {
  const num = Number(major);
  if (!Number.isFinite(num) || num <= 0) return NaN;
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

export function AdminFinanceSecurityDepositsCollectModal({ isOpen, defaultBranchId, branches, onClose, onSuccess }: Props) {
  const t = useTranslations('ADMIN_FINANCE_SECURITY_DEPOSITS');
  const tl = (k: string, f: string) => (typeof t.has === 'function' && t.has(k) ? t(k) : f);
  const [branchId, setBranchId] = useState(defaultBranchId ?? branches[0]?.id ?? '');
  const [memberId, setMemberId] = useState('');
  const [selectedMemberLabel, setSelectedMemberLabel] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [collectedDate, setCollectedDate] = useState(toToday);
  const [seatCode, setSeatCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const intentKeyRef = useRef<{ sig: string; key: string } | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setBranchId(defaultBranchId && defaultBranchId.toUpperCase() !== 'ALL' ? defaultBranchId : (branches[0]?.id ?? ''));
      setMemberId(''); setSelectedMemberLabel(''); setAmount(''); setCurrency('INR'); setCollectedDate(toToday()); setSeatCode(''); setError(null); intentKeyRef.current = null;
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, defaultBranchId, branches]);

  const handleMemberSelect = (opt: AdminFinanceSecurityDepositMemberOption | null) => {
    setMemberId(opt?.id ?? '');
    setSelectedMemberLabel(opt ? (opt.memberCode ? `${opt.name} (${opt.memberCode})` : opt.name) : '');
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!UUID_RE.test(branchId.trim())) { setError(tl('COLLECT_ERR_BRANCH', 'Please select a valid branch.')); return; }
    if (!UUID_RE.test(memberId.trim())) { setError(tl('COLLECT_ERR_MEMBER', 'Please select a member.')); return; }
    const depositAmountMinor = toMinor(amount, currency);
    if (!Number.isSafeInteger(depositAmountMinor) || depositAmountMinor <= 0) { setError(tl('COLLECT_ERR_AMOUNT', 'Deposit amount must be greater than zero.')); return; }
    if (!collectedDate || collectedDate > toToday()) { setError(tl('COLLECT_ERR_FUTURE_DATE', 'Collected date cannot be in the future.')); return; }
    setError(null);
    const body = { branchId: branchId.trim(), memberId: memberId.trim(), depositAmountMinor, currency, collectedDate, ...(seatCode.trim() ? { seatCode: seatCode.trim() } : {}) };
    const sig = JSON.stringify(body);
    if (intentKeyRef.current?.sig !== sig) intentKeyRef.current = { sig, key: createIdempotencyKey() };
    setIsSaving(true);
    try {
      await collectAdminSecurityDeposit(body, intentKeyRef.current.key);
      intentKeyRef.current = null;
      toast.success(tl('COLLECT_SUCCESS_TOAST', 'Security deposit collected and posted to liability ledger.'), { id: 'admin-finance-deposit-created' });
      onSuccess();
      onClose();
    } catch (err) {
      setError(resolveAdminFinanceSecurityDepositsErrorMessage(err, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic: tl('COLLECT_FAILED', 'Failed to collect security deposit.') }));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(next) => { if (!next && !isSaving) onClose(); }}>
      <DialogContent className="w-full max-w-lg rounded-2xl border border-border bg-overlay p-6 shadow-dialog">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2"><ShieldCheck size={18} className="text-success-text" aria-hidden="true" /><DialogTitle className="text-base font-bold text-text-primary">{tl('COLLECT_MODAL_TITLE', 'Collect Security Deposit')}</DialogTitle></div>
          <button type="button" disabled={isSaving} onClick={onClose} aria-label={tl('CLOSE_MODAL', 'Close modal')} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"><X size={18} aria-hidden="true" /></button>
        </div>
        <form onSubmit={(e) => void handleSubmit(e)} noValidate className="mt-4 space-y-3 text-xs">
          {error && <p role="alert" className="rounded-lg border border-danger bg-danger-bg p-2.5 text-danger-text font-semibold">{error}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label htmlFor="dep-branch" className="admin-label">{tl('BRANCH_LABEL', 'Branch')} *</label><select id="dep-branch" value={branchId} onChange={(e) => { setBranchId(e.target.value); setMemberId(''); setSelectedMemberLabel(''); }} className="admin-input min-h-11" required>{branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
            <div>
              <label htmlFor="dep-member" className="admin-label">{tl('MEMBER_LABEL', 'Member')} *</label>
              <AdminFinanceSecurityDepositsMemberCombobox
                id="dep-member"
                branchId={branchId}
                value={memberId}
                selectedLabel={selectedMemberLabel}
                disabled={isSaving || !branchId}
                onSelect={handleMemberSelect}
                labels={{
                  placeholder: tl('MEMBER_SELECT_PLACEHOLDER', 'Select a member...'),
                  searchPlaceholder: tl('MEMBER_SEARCH_PLACEHOLDER', 'Search by name, ID, or phone...'),
                  loading: tl('MEMBER_LOADING', 'Loading members...'),
                  noMatch: tl('MEMBER_NO_MATCH', 'No matching members found.'),
                  loadError: tl('MEMBER_LOAD_ERROR', 'Unable to load members.'),
                  clear: tl('MEMBER_CLEAR_ARIA', 'Clear selected member'),
                }}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div><label htmlFor="dep-amount" className="admin-label">{tl('AMOUNT_LABEL', 'Amount')} ({currency}) *</label><input id="dep-amount" type="number" step="0.01" min="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className="admin-input font-mono min-h-11 tabular-nums" required /></div>
            <div><label htmlFor="dep-currency" className="admin-label">{tl('CURRENCY_LABEL', 'Currency')}</label><select id="dep-currency" value={currency} onChange={(e) => setCurrency(e.target.value.toUpperCase())} className="admin-input font-mono min-h-11 cursor-pointer">{CORE_CURRENCY_OPTIONS.map((opt) => (<option key={opt.code} value={opt.code}>{opt.label}</option>))}{currency && !hasCoreCurrencyOption(currency) && (<option value={currency}>{currency}</option>)}</select></div>
            <div><label htmlFor="dep-date" className="admin-label">{tl('DATE_LABEL', 'Date')} *</label><input id="dep-date" type="date" max={toToday()} value={collectedDate} onChange={(e) => setCollectedDate(e.target.value)} className="admin-input min-h-11" required /></div>
          </div>
          <div><label htmlFor="dep-seat" className="admin-label">{tl('SEAT_CODE_LABEL', 'Seat Code (Optional)')}</label><input id="dep-seat" value={seatCode} onChange={(e) => setSeatCode(e.target.value)} maxLength={32} placeholder="e.g. A-12" className="admin-input min-h-11" /></div>
          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <button type="button" disabled={isSaving} onClick={onClose} className="admin-btn-ghost min-h-11">{tl('CANCEL_BTN', 'Cancel')}</button>
            <button type="submit" disabled={isSaving} className="admin-btn-primary min-h-11 disabled:opacity-50">{isSaving ? tl('COLLECTING_BTN', 'Collecting...') : tl('COLLECT_DEPOSIT_BTN', 'Collect Deposit')}</button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
