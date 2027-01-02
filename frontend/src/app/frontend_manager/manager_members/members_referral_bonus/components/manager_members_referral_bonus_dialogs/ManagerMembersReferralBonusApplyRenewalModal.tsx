'use client';

import type { ReferralRow } from '@/app/frontend_manager/manager_members/members_referral_bonus/types/ManagerMembersReferralBonusComponentTypes';
import { formatReferralIstIsoDate, getReferralCurrencyDivisor } from '@/app/frontend_manager/manager_members/members_referral_bonus/utils/ManagerMembersReferralBonusFormatting';
import {
  applyReferralBonusToNextRenewal,
  formatReferralInr,
  getReferralRenewalFinanceUrl,
  parseBonusNumber,
  parseReferrerInfo,
  type ReferrerCandidateLookup,
} from '@/app/frontend_manager/manager_members/members_referral_bonus/utils/ManagerMembersReferralBonusRenewalAdjustment';
import { Calendar, Check, ExternalLink, Gift, IndianRupee, Loader2, Receipt, ShieldCheck, User, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { toast } from '@/lib/toast';
export interface ManagerMembersReferralBonusApplyRenewalModalProps {
  isOpen: boolean; onClose: () => void; referral: ReferralRow | null;
  candidates?: ReadonlyArray<ReferrerCandidateLookup>;
  onApplied: (updatedReferral: ReferralRow) => Promise<boolean> | boolean;
}
const DISCOUNT_PRESETS = [200, 300, 500];
export function ManagerMembersReferralBonusApplyRenewalModal({ isOpen, onClose, referral, candidates = [], onApplied }: ManagerMembersReferralBonusApplyRenewalModalProps) {
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const openerRef = useRef<HTMLElement | null>(null);
  const initKeyRef = useRef<string | null>(null);
  useModalScrollLock(isOpen && Boolean(referral));

  const divisor = getReferralCurrencyDivisor(referral?.currency || 'INR');
  const availableBalance = referral
    ? typeof referral.balanceMinor === 'number'
      ? referral.balanceMinor / divisor
      : typeof referral.bonusMinor === 'number'
        ? referral.bonusMinor / divisor
        : parseBonusNumber(referral.bonus)
    : 0;

  useEffect(() => {
    if (!isOpen || !referral) {
      initKeyRef.current = null;
      return;
    }
    const key = `${referral.id}:${referral.balanceMinor ?? referral.bonusMinor ?? referral.bonus}`;
    if (initKeyRef.current === key) return;
    initKeyRef.current = key;
    const refDivisor = getReferralCurrencyDivisor(referral.currency || 'INR');
    const initial = typeof referral.balanceMinor === 'number'
      ? referral.balanceMinor / refDivisor
      : typeof referral.bonusMinor === 'number'
        ? referral.bonusMinor / refDivisor
        : parseBonusNumber(referral.bonus);
    setDiscountAmount(initial > 0 ? initial : 0);
  }, [isOpen, referral]);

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

  if (!isOpen || !referral) return null;

  const currency = referral.currency || 'INR';
  const referrerDetails = parseReferrerInfo(referral.referrer, candidates, referral.referrerMemberId);
  const standardFee = referrerDetails.monthlyFee ?? 0;
  // Cap against available referral balance (and live fee when known) — never min="50" max="0".
  const maxAllowed =
    standardFee > 0 && availableBalance > 0
      ? Math.min(standardFee, availableBalance)
      : availableBalance > 0
        ? availableBalance
        : standardFee;
  const minAllowed = 1;
  const netPayable = standardFee > 0 ? Math.max(0, standardFee - discountAmount) : 0;

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!Number.isFinite(discountAmount) || discountAmount <= 0) {
      toast.error(`Discount amount must be greater than ${formatReferralInr(0, currency)}.`, { id: 'referral-apply-bad-amount' });
      return;
    }
    if (availableBalance > 0 && discountAmount > availableBalance) {
      toast.error(`Discount cannot exceed available balance of ${formatReferralInr(availableBalance, currency)}.`, { id: 'referral-apply-exceed-balance' });
      return;
    }

    const updatedReferral: ReferralRow = {
      ...referral,
      status: availableBalance > 0 && discountAmount < availableBalance ? 'Partial' : 'Adjusted in Renewal',
      method: 'Fee Discount',
      appliedDiscountAmount: discountAmount,
      appliedRenewalDate: formatReferralIstIsoDate(),
    };

    setIsSubmitting(true);
    try {
      const ok = await onApplied(updatedReferral);
      if (!ok) return;
      const result = applyReferralBonusToNextRenewal(
        referral.id,
        referral.referrer,
        referral.referred,
        discountAmount,
        candidates,
      );
      toast.success(result.message, { id: 'referral-apply-success' });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const financeMemberId = referrerDetails.memberUuid || referral.referrerMemberId || '';

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="apply-renewal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-border bg-overlay p-4 sm:p-6 shadow-dialog space-y-4 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-border pb-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-success-bg text-success-text flex items-center justify-center shrink-0">
              <Receipt size={22} className="text-success-text" />
            </div>
            <div>
              <h3 id="apply-renewal-title" className="text-base sm:text-lg font-bold text-primary-text">
                Apply Referral Bonus to Renewal
              </h3>
              <p className="text-xs text-text-secondary">
                Adjust referral credit into member&apos;s upcoming monthly fee renewal
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="min-h-11 min-w-11 flex items-center justify-center text-text-secondary hover:text-primary-text p-1 rounded-lg hover:bg-surface-zebra motion-safe:transition-colors cursor-pointer disabled:opacity-50"
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-3 rounded-xl bg-surface border border-border text-xs flex items-start gap-2.5 shrink-0">
          <ShieldCheck size={16} className="text-success-text shrink-0 mt-0.5" />
          <p className="text-text-secondary leading-relaxed">
            Library Referral Policy: Referral bonuses can be adjusted directly against the student&apos;s next monthly fee renewal.
          </p>
        </div>

        <form onSubmit={handleApply} className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
          <div className="p-3.5 rounded-xl bg-surface-highlight border border-border space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">Referrer Student Profile</span>
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-primary-subtle text-primary-text border border-primary truncate max-w-[160px]">
                {referral.id}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3 pt-1">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-primary-subtle text-primary-text flex items-center justify-center shrink-0">
                  <User size={16} />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-primary-text">{referrerDetails.name}</h4>
                  <p className="text-xs text-text-secondary">
                    Smart ID: {referrerDetails.smartId || '—'} · Seat: {referrerDetails.seat || '—'}
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className="text-xs text-text-secondary block">Current Plan</span>
                <span className="font-semibold text-primary-text">{referrerDetails.currentPlan}</span>
              </div>
            </div>
            <div className="pt-2 border-t border-border flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
              <span>Referred: <strong className="text-primary-text">{referral.referred}</strong></span>
              <span className="inline-flex items-center gap-1">
                <Calendar size={12} className="text-primary-text" />
                <span>Next Renewal: {referrerDetails.nextRenewalDate}</span>
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="renewal-discount-input" className="font-semibold text-primary-text block">
                {`Renewal Discount Amount (${currency}) *`}
              </label>
              <span className="text-xs text-text-secondary">
                {`Available: ${formatReferralInr(availableBalance, currency)}`}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {DISCOUNT_PRESETS.filter((preset) => maxAllowed <= 0 || preset <= maxAllowed).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setDiscountAmount(preset)}
                  className={`flex-1 min-h-11 py-1.5 px-3 rounded-lg text-xs font-semibold border motion-safe:transition-all cursor-pointer ${
                    discountAmount === preset
                      ? 'bg-success-bg text-success-text border-success shadow-sm'
                      : 'bg-surface border-border text-text-secondary hover:text-primary-text hover:bg-surface-zebra'
                  }`}
                >
                  {formatReferralInr(preset, currency)}
                </button>
              ))}
            </div>
            <div className="mgr-input-icon-wrap relative">
              <IndianRupee size={15} className="mgr-input-icon absolute left-3 top-1/2 -translate-y-1/2 text-success-text pointer-events-none" />
              <input
                id="renewal-discount-input"
                name="discountAmount"
                type="number"
                min={minAllowed}
                max={maxAllowed > 0 ? maxAllowed : undefined}
                step="any"
                required
                className="mgr-input mgr-input-with-icon !pl-10 text-xs w-full min-h-11 font-mono"
                value={discountAmount === 0 ? '' : discountAmount}
                placeholder="0"
                onChange={(e) => {
                  const raw = e.target.value;
                  setDiscountAmount(raw === '' ? 0 : Math.max(0, Number(raw) || 0));
                }}
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-success-bg border border-success space-y-2">
            <div className="flex items-center justify-between text-xs text-text-secondary">
              <span>Standard Monthly Renewal Fee</span>
              <span className="font-mono text-primary-text font-semibold">
                {standardFee > 0 ? formatReferralInr(standardFee, currency) : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-success-text font-semibold">
              <span className="flex items-center gap-1.5">
                <Gift size={13} className="text-success-text" />
                <span>Referral Bonus Deduction</span>
              </span>
              <span className="font-mono">{`-${formatReferralInr(discountAmount, currency)}`}</span>
            </div>
            <div className="pt-2 border-t border-success flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-primary-text block">Net Payable Renewal Fee</span>
                <span className="text-xs text-text-secondary">To be collected at next monthly cycle</span>
              </div>
              <span className="text-base font-extrabold font-mono text-success-text">
                {standardFee > 0 ? formatReferralInr(netPayable, currency) : '—'}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between p-2.5 rounded-xl bg-surface border border-border">
            <span className="text-xs text-text-secondary">Want to collect renewal payment at the desk now?</span>
            <a
              href={getReferralRenewalFinanceUrl(financeMemberId, discountAmount, referral.id)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary-text hover:underline shrink-0"
              title="Open Finance Renewals desk in new tab"
            >
              <span>Renewal Desk</span>
              <ExternalLink size={12} />
            </a>
          </div>

          <div className="flex flex-col-reverse sm:flex-row justify-end items-center gap-2 sm:gap-3 pt-3 border-t border-border">
            <button type="button" disabled={isSubmitting} onClick={onClose} className="min-h-11 px-4 py-2 text-xs font-semibold rounded-xl border border-border text-text-secondary hover:text-primary-text hover:bg-surface-zebra motion-safe:transition-colors cursor-pointer w-full sm:w-auto disabled:opacity-50">Cancel</button>
            <button type="submit" disabled={isSubmitting || maxAllowed <= 0} className="min-h-11 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-success hover:opacity-90 text-on-success shadow-card motion-safe:transition-colors cursor-pointer w-full sm:w-auto disabled:opacity-50">
              {isSubmitting ? <Loader2 size={14} className="motion-safe:animate-spin" /> : <Check size={14} />}
              <span>{isSubmitting ? 'Applying…' : 'Apply to Next Renewal'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ManagerMembersReferralBonusApplyRenewalModal;
