'use client';

import { useManagerMembersReferralBonusCandidates } from '@/app/frontend_manager/manager_members/members_referral_bonus/hooks/useManagerMembersReferralBonusCandidates';
import type { ReferralRow } from '@/app/frontend_manager/manager_members/members_referral_bonus/types/ManagerMembersReferralBonusComponentTypes';
import { formatReferralLocalIsoDate } from '@/app/frontend_manager/manager_members/members_referral_bonus/utils/ManagerMembersReferralBonusFormatting';
import { formatReferralInr } from '@/app/frontend_manager/manager_members/members_referral_bonus/utils/ManagerMembersReferralBonusRenewalAdjustment';
import { SearchableCombobox,type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';
import { AlertCircle, CheckCircle2, Gift, IndianRupee, Info } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

interface ManagerMembersReferralBonusAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddReferral: (newRecord: ReferralRow) => Promise<boolean> | boolean | void;
  nextId: string;
}

export function ManagerMembersReferralBonusAddModal({
  isOpen,
  onClose,
  onAddReferral,
  nextId,
}: ManagerMembersReferralBonusAddModalProps) {
  const [referrer, setReferrer] = useState('');
  const [referred, setReferred] = useState('');
  const [bonusAmount, setBonusAmount] = useState('500');
  const [method, setMethod] = useState('Fee Discount');
  const [validationError, setValidationError] = useState<{ field: 'referrer' | 'referred' | 'same'; message: string } | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      openerRef.current?.focus();
    };
  }, [isOpen, onClose]);

  const candidateStudents = useManagerMembersReferralBonusCandidates(isOpen);

  const studentOptions: ComboboxOption[] = useMemo(() => {
    return candidateStudents.map((s) => ({
      value: `${s.name} (${s.id})`,
      label: `${s.name} (${s.id})`,
      subLabel: `Phone: ${s.phone} · Seat: ${s.seat || 'General'}`,
      badge: s.status,
    }));
  }, [candidateStudents]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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

    const cleanBonus = parseInt(bonusAmount, 10);
    if (!Number.isFinite(cleanBonus) || cleanBonus <= 0) {
      toast.error('Please enter a valid bonus amount greater than 0.', { id: 'referral-add-bad-bonus' });
      return;
    }
    const matchedReferrer = candidateStudents.find((s) => `${s.name} (${s.id})` === referrer.trim());

    const newRecord: ReferralRow = {
      id: nextId,
      referrerMemberId: matchedReferrer?.memberUuid || matchedReferrer?.id || undefined,
      referrer: referrer.trim(),
      referred: referred.trim(),
      date: formatReferralLocalIsoDate(),
      status: 'Pending',
      bonus: formatReferralInr(cleanBonus),
      bonusMinor: cleanBonus * 100,
      method,
    };
    const ok = await onAddReferral(newRecord);
    if (ok === false) return;
    setReferrer('');
    setReferred('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="referral-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-border bg-overlay p-4 sm:p-6 shadow-dialog space-y-4 max-h-[90vh] flex flex-col">
        {/* Modal Header */}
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
                Assign referral reward credits to an enrolled library member
              </p>
            </div>
          </div>
        </div>

        {/* Info Banner */}
        <div className="p-2.5 rounded-xl bg-surface-highlight border border-border text-xs text-text-secondary flex items-start gap-2 shrink-0">
          <Info size={14} className="text-primary-text shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            {"Referrals are automatically recorded when a new student declares their referrer on the New Admission Form. Use this form only for manual adjustments."}
          </span>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
          {/* Referrer Student Picker */}
          <div>
            <label htmlFor="referral-referrer-select" className="font-semibold text-primary-text block mb-1">
              Referrer Student (Name & Smart ID) *
            </label>
            <SearchableCombobox
              id="referral-referrer-select"
              options={studentOptions}
              value={referrer}
              onChange={(val) => {
                setReferrer(val);
                if (validationError?.field === 'referrer' || validationError?.field === 'same') setValidationError(null);
              }}
              aria-label="Referrer Student (Name & Smart ID)"
              aria-invalid={validationError?.field === 'referrer'}
              aria-describedby={validationError?.field === 'referrer' ? 'referral-referrer-error' : undefined}
              placeholder="Search existing referrer student (e.g. Rahul, LIB-001)..."
              searchPlaceholder="Type student name or ID..."
            />
            {validationError?.field === 'referrer' && (
              <p id="referral-referrer-error" role="alert" className="text-danger-text text-xs mt-1">
                {validationError.message}
              </p>
            )}
          </div>

          {/* Referred New Student Picker */}
          <div>
            <label htmlFor="referral-referred-select" className="font-semibold text-primary-text block mb-1">
              Referred New Student (Admitted Member) *
            </label>
            <SearchableCombobox
              id="referral-referred-select"
              options={studentOptions}
              value={referred}
              onChange={(val) => {
                setReferred(val);
                if (validationError?.field === 'referred' || validationError?.field === 'same') setValidationError(null);
              }}
              aria-label="Referred New Student (Admitted Member)"
              aria-invalid={validationError?.field === 'referred' || validationError?.field === 'same'}
              aria-describedby={validationError?.field === 'referred' ? 'referral-referred-error' : undefined}
              placeholder="Search newly admitted student (e.g. Priya, LIB-002)..."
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
              <label className="font-semibold text-primary-text block mb-1">Bonus Amount (INR)</label>
              <div className="mgr-input-icon-wrap relative">
                <IndianRupee size={15} className="mgr-input-icon absolute left-3 top-1/2 -translate-y-1/2 text-success-text pointer-events-none" />
                <input maxLength={100}
                  type="number"
                  min="50"
                  step="50"
                  className="mgr-input mgr-input-with-icon !pl-10 text-xs w-full h-9 font-mono"
                  value={bonusAmount}
                  onChange={(e) => setBonusAmount(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className="font-semibold text-primary-text block mb-1">Reward Method</label>
              <div className="mgr-input-icon-wrap relative">
                <Gift size={15} className="mgr-input-icon absolute left-3 top-1/2 -translate-y-1/2 text-warning-text pointer-events-none" />
                <select
                  className="mgr-select !pl-10 text-xs w-full h-9"
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                >
                  <option value="Fee Discount">Fee Discount</option>
                  <option value="UPI Cash">UPI Cash</option>
                  <option value="Locker Credit">Locker Credit</option>
                  <option value="Validity Extension">15-Day Free Extension</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row justify-end items-center gap-2 sm:gap-3 pt-4 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center min-h-11 text-xs px-4 w-full sm:w-auto font-semibold rounded-xl bg-danger-bg text-danger-text border border-border hover:opacity-90 motion-safe:transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={Boolean(referrer && referred && referrer === referred)}
              className="mgr-btn-primary inline-flex items-center justify-center gap-2 min-h-11 text-xs px-5 w-full sm:w-auto font-semibold motion-safe:transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <CheckCircle2 size={16} className="text-on-primary shrink-0" />
              <span>Confirm Referral</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
export default ManagerMembersReferralBonusAddModal;
