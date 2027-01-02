'use client';

import { useManagerMembersReferralBonusCandidates } from '@/app/frontend_manager/manager_members/members_referral_bonus/hooks/useManagerMembersReferralBonusCandidates';
import type {
  ManagerMembersReferralBonusTenantScope,
  ReferralRow,
} from '@/app/frontend_manager/manager_members/members_referral_bonus/types/ManagerMembersReferralBonusComponentTypes';
import { formatReferralIstIsoDate } from '@/app/frontend_manager/manager_members/members_referral_bonus/utils/ManagerMembersReferralBonusFormatting';
import { parseReferralRupeesToMinor } from '@/app/frontend_manager/manager_members/members_referral_bonus/utils/ManagerMembersReferralBonusMoney';
import { formatReferralInr } from '@/app/frontend_manager/manager_members/members_referral_bonus/utils/ManagerMembersReferralBonusRenewalAdjustment';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { AlertCircle, CheckCircle2, Gift, IndianRupee, Info, Loader2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

interface ManagerMembersReferralBonusAddModalProps {
  isOpen: boolean;
  tenantScope?: ManagerMembersReferralBonusTenantScope;
  onClose: () => void;
  onAddReferral: (newRecord: ReferralRow) => Promise<boolean> | boolean | void;
  nextId: string;
}

function maskReferralPhone(phone?: string): string {
  const digits = (phone ?? '').replace(/\D/g, '');
  if (!digits) return '—';
  return digits.length >= 4 ? `••••••${digits.slice(-4)}` : '••••';
}

function toReferralCandidateOptions(
  rows: readonly { id: string; name: string; phone?: string; seat?: string; status: string }[],
): ComboboxOption[] {
  return rows.map((s) => ({
    value: `${s.name} (${s.id})`,
    label: `${s.name} (${s.id})`,
    subLabel: `Phone: ${maskReferralPhone(s.phone)} · Seat: ${s.seat || '—'}`,
    badge: s.status,
  }));
}

export function ManagerMembersReferralBonusAddModal({
  isOpen,
  tenantScope,
  onClose,
  onAddReferral,
  nextId,
}: ManagerMembersReferralBonusAddModalProps) {
  const [referrer, setReferrer] = useState('');
  const [referred, setReferred] = useState('');
  const [bonusAmount, setBonusAmount] = useState('500');
  const [method, setMethod] = useState<'Fee Discount' | 'UPI Cash'>('Fee Discount');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<{ field: 'referrer' | 'referred' | 'same'; message: string } | null>(null);
  const [referrerSearch, setReferrerSearch] = useState('');
  const [referredSearch, setReferredSearch] = useState('');
  const [debouncedReferrerSearch, setDebouncedReferrerSearch] = useState('');
  const [debouncedReferredSearch, setDebouncedReferredSearch] = useState('');
  const openerRef = useRef<HTMLElement | null>(null);
  useModalScrollLock(isOpen);

  useEffect(() => { const t = window.setTimeout(() => setDebouncedReferrerSearch(referrerSearch), 300); return () => window.clearTimeout(t); }, [referrerSearch]);
  useEffect(() => { const t = window.setTimeout(() => setDebouncedReferredSearch(referredSearch), 300); return () => window.clearTimeout(t); }, [referredSearch]);

  useEffect(() => {
    if (!isOpen) return;
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      openerRef.current?.focus();
    };
  }, [isOpen, isSubmitting, onClose]);

  const referrerCandidates = useManagerMembersReferralBonusCandidates(isOpen, tenantScope, debouncedReferrerSearch);
  const referredCandidates = useManagerMembersReferralBonusCandidates(isOpen, tenantScope, debouncedReferredSearch);
  const candidateStudents = useMemo(() => {
    const seen = new Map<string, (typeof referrerCandidates)[number]>();
    for (const c of [...referrerCandidates, ...referredCandidates]) seen.set(c.memberUuid || c.id, c);
    return Array.from(seen.values());
  }, [referrerCandidates, referredCandidates]);
  const referrerOptions = useMemo(() => toReferralCandidateOptions(referrerCandidates), [referrerCandidates]);
  const referredOptions = useMemo(() => toReferralCandidateOptions(referredCandidates), [referredCandidates]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!referrer.trim()) {
      const msg = 'Please select the Referrer Student.';
      setValidationError({ field: 'referrer', message: msg });
      toast.error(msg, { id: 'referral-add-missing-referrer' });
      return;
    }
    if (!referred.trim()) {
      const msg = 'Please select the Referred New Student.';
      setValidationError({ field: 'referred', message: msg });
      toast.error(msg, { id: 'referral-add-missing-referred' });
      return;
    }
    if (referrer.trim() === referred.trim()) {
      const msg = 'Referrer and Referred student cannot be the same person.';
      setValidationError({ field: 'same', message: msg });
      toast.error(msg, { id: 'referral-add-same-person' });
      return;
    }
    setValidationError(null);

    const parsedBonus = Number(bonusAmount);
    if (!Number.isFinite(parsedBonus) || parsedBonus <= 0) {
      toast.error('Please enter a valid bonus amount greater than 0.', { id: 'referral-add-bad-bonus' });
      return;
    }
    const bonusMinor = parseReferralRupeesToMinor(bonusAmount);
    const matchedReferrer = candidateStudents.find((s) => `${s.name} (${s.id})` === referrer.trim());
    const matchedReferred = candidateStudents.find((s) => `${s.name} (${s.id})` === referred.trim());

    const newRecord: ReferralRow = {
      id: nextId,
      referrerMemberId: matchedReferrer?.memberUuid || matchedReferrer?.id || undefined,
      referredMemberId: matchedReferred?.memberUuid || undefined,
      referrer: referrer.trim(),
      referred: matchedReferred?.name || referred.trim(),
      date: formatReferralIstIsoDate(),
      status: 'Pending',
      bonus: formatReferralInr(parsedBonus),
      bonusMinor,
      balanceMinor: bonusMinor,
      redeemedMinor: 0,
      method,
    };
    setIsSubmitting(true);
    try {
      const ok = await onAddReferral(newRecord);
      if (ok === false) return;
      setReferrer('');
      setReferred('');
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="referral-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-border bg-overlay p-4 sm:p-6 shadow-dialog space-y-4 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-border pb-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-subtle text-primary-text flex items-center justify-center shrink-0">
              <Gift size={22} className="text-primary-text" />
            </div>
            <div>
              <h3 id="referral-modal-title" className="text-base sm:text-lg font-bold text-primary-text">
                Record New Student Referral
              </h3>
              <p className="text-xs text-text-secondary">
                Assign referral reward credits to an active library member
              </p>
            </div>
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-surface-highlight border border-border text-xs text-text-secondary flex items-start gap-2 shrink-0">
          <Info size={14} className="text-primary-text shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Referrals are automatically recorded on the New Admission Form. Use this form only for manual adjustments.
          </span>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
          <div>
            <label htmlFor="referral-referrer-select" className="font-semibold text-primary-text block mb-1">
              Referrer Student (Name &amp; Smart ID) *
            </label>
            <SearchableCombobox
              id="referral-referrer-select"
              options={referrerOptions}
              value={referrer}
              search={referrerSearch}
              onSearchChange={setReferrerSearch}
              onChange={(val) => {
                setReferrer(val);
                if (validationError?.field === 'referrer' || validationError?.field === 'same') setValidationError(null);
              }}
              aria-label="Referrer Student (Name & Smart ID)"
              aria-invalid={validationError?.field === 'referrer'}
              aria-describedby={validationError?.field === 'referrer' ? 'referral-referrer-error' : undefined}
              placeholder="Search active referrer student..."
              searchPlaceholder="Type student name or ID..."
            />
            {validationError?.field === 'referrer' && (
              <p id="referral-referrer-error" role="alert" className="text-danger-text text-xs mt-1">
                {validationError.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="referral-referred-select" className="font-semibold text-primary-text block mb-1">
              Referred New Student (Admitted Member) *
            </label>
            <SearchableCombobox
              id="referral-referred-select"
              options={referredOptions}
              value={referred}
              search={referredSearch}
              onSearchChange={setReferredSearch}
              onChange={(val) => {
                setReferred(val);
                if (validationError?.field === 'referred' || validationError?.field === 'same') setValidationError(null);
              }}
              aria-label="Referred New Student (Admitted Member)"
              aria-invalid={validationError?.field === 'referred' || validationError?.field === 'same'}
              aria-describedby={validationError?.field === 'referred' ? 'referral-referred-error' : undefined}
              placeholder="Search newly admitted student..."
              searchPlaceholder="Type admitted student name or ID..."
            />
            {validationError?.field === 'referred' && (
              <p id="referral-referred-error" role="alert" className="text-danger-text text-xs mt-1">
                {validationError.message}
              </p>
            )}
          </div>

          {referrer && referred && referrer === referred && (
            <p className="flex items-center gap-1.5 text-danger-text font-medium p-2 rounded-lg bg-danger-bg border border-border">
              <AlertCircle size={14} className="shrink-0 text-danger-text" />
              <span>Referrer and Referred student cannot be identical.</span>
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div>
              <label htmlFor="referral-bonus-amount" className="font-semibold text-primary-text block mb-1">
                Bonus Amount (INR)
              </label>
              <div className="mgr-input-icon-wrap relative">
                <IndianRupee size={15} className="mgr-input-icon absolute left-3 top-1/2 -translate-y-1/2 text-success-text pointer-events-none" />
                <input
                  id="referral-bonus-amount"
                  name="bonusAmount"
                  type="number"
                  min="1"
                  step="any"
                  className="mgr-input mgr-input-with-icon !pl-10 text-xs w-full min-h-11 font-mono"
                  value={bonusAmount}
                  onChange={(e) => setBonusAmount(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label htmlFor="referral-payout-method" className="font-semibold text-primary-text block mb-1">
                Planned Payout Method
              </label>
              <div className="mgr-input-icon-wrap relative">
                <Gift size={15} className="mgr-input-icon absolute left-3 top-1/2 -translate-y-1/2 text-warning-text pointer-events-none" />
                <select
                  id="referral-payout-method"
                  name="method"
                  className="mgr-select !pl-10 text-xs w-full min-h-11"
                  value={method}
                  onChange={(e) => setMethod(e.target.value as 'Fee Discount' | 'UPI Cash')}
                >
                  <option value="Fee Discount">Fee Discount</option>
                  <option value="UPI Cash">UPI Cash</option>
                </select>
              </div>
              <p className="text-xs text-text-secondary mt-1">
                Final payout mode (Fee Adjustment / Cash-UPI) is confirmed when approving the payout voucher.
              </p>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row justify-end items-center gap-2 sm:gap-3 pt-4 border-t border-border">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="inline-flex items-center justify-center min-h-11 text-xs px-4 w-full sm:w-auto font-semibold rounded-xl bg-danger-bg text-danger-text border border-border hover:opacity-90 motion-safe:transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || Boolean(referrer && referred && referrer === referred)}
              className="mgr-btn-primary inline-flex items-center justify-center gap-2 min-h-11 text-xs px-5 w-full sm:w-auto font-semibold motion-safe:transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? <Loader2 size={16} className="motion-safe:animate-spin shrink-0" /> : <CheckCircle2 size={16} className="text-on-primary shrink-0" />}
              <span>{isSubmitting ? 'Saving…' : 'Confirm Referral'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
export default ManagerMembersReferralBonusAddModal;
