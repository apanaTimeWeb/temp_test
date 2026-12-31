'use client';
// RESPONSIBILITY: Accessible modal to create a referral record (POST /api/v1/admin/finance/referrals).

import { createAdminReferral } from '@/app/frontend_admin/admin_finance/finance_referrals/api/admin_finance_referrals.api';
import { resolveAdminFinanceReferralsErrorMessage } from '@/app/frontend_admin/admin_finance/finance_referrals/utils/resolveAdminFinanceReferralsErrorMessage';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { SearchableCombobox } from '@/components/ui/combobox/SearchableCombobox';
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { CORE_CURRENCY_OPTIONS, hasCoreCurrencyOption } from '@/lib/currency_options';
import { toast } from '@/lib/toast';
import { Users2, X } from 'lucide-react';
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

export function AdminFinanceReferralsCreateModal({ isOpen, defaultBranchId, branches, onClose, onSuccess }: Props) {
  const t = useTranslations('ADMIN_FINANCE_REFERRALS');
  const tl = (k: string, f: string) => (typeof t.has === 'function' && t.has(k) ? t(k) : f);
  const [branchId, setBranchId] = useState(defaultBranchId ?? branches[0]?.id ?? '');
  const [referrerMemberId, setReferrerMemberId] = useState('');
  const [selectedReferrer, setSelectedReferrer] = useState<{ id: string; name: string; smartId: string | null } | null>(null);
  const [memberSearch, setMemberSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [memberOptions, setMemberOptions] = useState<Array<{ id: string; name: string; smartId: string | null }>>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [referredNames, setReferredNames] = useState('');
  const [bonusAmount, setBonusAmount] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const intentKeyRef = useRef<{ sig: string; key: string } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setBranchId(defaultBranchId && defaultBranchId.toUpperCase() !== 'ALL' ? defaultBranchId : (branches[0]?.id ?? ''));
      setReferrerMemberId(''); setSelectedReferrer(null); setMemberSearch(''); setDebouncedSearch(''); setReferredNames(''); setBonusAmount(''); setCurrency('INR'); setError(null); intentKeyRef.current = null;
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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!UUID_RE.test(branchId.trim())) { setError(tl('ERR_BRANCH', 'Please select a valid branch.')); return; }
    if (!UUID_RE.test(referrerMemberId.trim())) { setError(tl('ERR_REFERRER_UUID', 'Enter a valid Referrer Member UUID.')); return; }
    const bonusEarnedMinor = toMinor(bonusAmount || '0', currency);
    if (!Number.isSafeInteger(bonusEarnedMinor) || bonusEarnedMinor < 0) { setError(tl('ERR_BONUS_NON_NEG', 'Bonus amount must be non-negative.')); return; }
    const names = referredNames.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 100);
    setError(null);
    const body = { branchId: branchId.trim(), referrerMemberId: referrerMemberId.trim(), referredMemberNames: names, bonusEarnedMinor, currency };
    const sig = JSON.stringify(body);
    if (intentKeyRef.current?.sig !== sig) intentKeyRef.current = { sig, key: createIdempotencyKey() };
    setIsSaving(true);
    try {
      await createAdminReferral(body, intentKeyRef.current.key);
      intentKeyRef.current = null;
      toast.success(tl('CREATE_SUCCESS_TOAST', 'Referral record created and bonus posted to ledger.'), { id: 'admin-finance-referral-created' });
      onSuccess();
      onClose();
    } catch (err) {
      setError(resolveAdminFinanceReferralsErrorMessage(err, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic: tl('CREATE_FAILED', 'Failed to create referral.') }));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(next) => { if (!next && !isSaving) onClose(); }}>
      <DialogContent className="w-full max-w-lg rounded-2xl border border-border bg-overlay p-6 shadow-dialog">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2"><Users2 size={18} className="text-primary-text" aria-hidden="true" /><DialogTitle className="text-base font-bold text-text-primary">{tl('CREATE_MODAL_TITLE', 'Add Referral Bonus')}</DialogTitle></div>
          <button type="button" disabled={isSaving} onClick={onClose} aria-label={tl('CLOSE_MODAL', 'Close modal')} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"><X size={18} aria-hidden="true" /></button>
        </div>
        <form onSubmit={(e) => void handleSubmit(e)} noValidate className="mt-4 space-y-3 text-xs">
          {error && <p role="alert" className="rounded-lg border border-danger bg-danger-bg p-2.5 text-danger-text font-semibold">{error}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label htmlFor="refc-branch" className="admin-label">{tl('BRANCH_LABEL', 'Branch')} *</label><select id="refc-branch" value={branchId} onChange={(e) => setBranchId(e.target.value)} className="admin-input min-h-11" required>{branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
            <div>
              <label htmlFor="refc-member" className="admin-label">{tl('REFERRER_MEMBER_LABEL', 'Referrer Student')} *</label>
              <SearchableCombobox
                id="refc-member"
                value={referrerMemberId}
                search={memberSearch}
                onSearchChange={setMemberSearch}
                onChange={(val) => {
                  setReferrerMemberId(val);
                  setSelectedReferrer(memberOptions.find((m) => m.id === val) ?? null);
                }}
                options={(selectedReferrer && !memberOptions.some((m) => m.id === selectedReferrer.id) ? [selectedReferrer, ...memberOptions] : memberOptions).map((m) => ({
                  value: m.id,
                  label: `${m.name}${m.smartId ? ` (${m.smartId})` : ''}`,
                }))}
                placeholder={loadingMembers ? 'Loading students...' : 'Select referrer student...'}
                searchPlaceholder="Search student name or Smart ID..."
                countLabel="students"
              />
            </div>
          </div>
          <div><label htmlFor="refc-names" className="admin-label">{tl('REFERRED_NAMES_LABEL', 'Referred Student Names (comma-separated)')}</label><input id="refc-names" value={referredNames} onChange={(e) => setReferredNames(e.target.value)} placeholder="e.g. Rohan Verma, Sneha Singh" className="admin-input min-h-11" /></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label htmlFor="refc-bonus" className="admin-label">{t('BONUS_EARNED')} ({currency}) *</label><input id="refc-bonus" type="number" step="0.01" min="0" value={bonusAmount} onChange={(e) => setBonusAmount(e.target.value)} className="admin-input font-mono min-h-11 tabular-nums" required /></div>
            <div><label htmlFor="refc-currency" className="admin-label">{tl('CURRENCY_LABEL', 'Currency')}</label><select id="refc-currency" value={currency} onChange={(e) => setCurrency(e.target.value.toUpperCase())} className="admin-input font-mono min-h-11 cursor-pointer">{CORE_CURRENCY_OPTIONS.map((opt) => (<option key={opt.code} value={opt.code}>{opt.label}</option>))}{currency && !hasCoreCurrencyOption(currency) && (<option value={currency}>{currency}</option>)}</select></div>
          </div>
          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <button type="button" disabled={isSaving} onClick={onClose} className="admin-btn-ghost min-h-11">{tl('CANCEL_BTN', 'Cancel')}</button>
            <button type="submit" disabled={isSaving} className="admin-btn-primary min-h-11 disabled:opacity-50">{isSaving ? tl('SAVING_BTN', 'Saving...') : tl('CREATE_REFERRAL_BTN', 'Create Referral')}</button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
