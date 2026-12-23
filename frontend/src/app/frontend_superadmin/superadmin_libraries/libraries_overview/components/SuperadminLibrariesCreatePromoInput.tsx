'use client';
// RESPONSIBILITY: Optional onboarding promo code input + 1:1 validation feedback for Create Library Wizard Step C.
// FLOW: SuperadminLibrariesCreateStepPlanPicker -> SuperadminLibrariesCreatePromoInput -> validateLibraryOnboardingPromotion
import { useState } from 'react';
import { Tag, X } from 'lucide-react';
import { validateLibraryOnboardingPromotion } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/api/superadmin_libraries_overview.api';
import type {
  LibraryCreateBillingCycle,
  LibraryPlanSelectionState,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesCreateAccountTypes';

interface PromoInputProps {
  selection: LibraryPlanSelectionState;
  planId: string;
  billingCycle: LibraryCreateBillingCycle;
  onChange: (patch: Partial<LibraryPlanSelectionState>) => void;
}

function formatMinor(minorStr: string, currency: string): string {
  const amount = Number(minorStr) / 100;
  if (!Number.isFinite(amount)) return minorStr;
  try {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: currency || 'INR', maximumFractionDigits: 2 }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
}

export default function SuperadminLibrariesCreatePromoInput({
  selection,
  planId,
  billingCycle,
  onChange,
}: PromoInputProps) {
  const [status, setStatus] = useState<'idle' | 'applying' | 'applied' | 'error'>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const code = selection.couponCode ?? '';

  const handleApply = async () => {
    const normalized = code.trim().toUpperCase();
    if (!normalized) return;
    setStatus('applying');
    setMessage(null);
    try {
      const res = await validateLibraryOnboardingPromotion(normalized, planId, billingCycle);
      if (!res.success) {
        setStatus('error');
        setMessage(res.errorCode || 'Promo code is invalid, expired, exhausted, or not eligible for this plan.');
        onChange({ appliedPromoCode: undefined, appliedDiscountSummary: undefined, finalPriceMinor: undefined });
        return;
      }
      const d = res.data;
      const summary = `${d.code} (-${d.effectiveDiscountPercent}% / ${formatMinor(d.computedDiscountMinor, d.currency)}) → ${formatMinor(d.finalAmountMinor, d.currency)}`;
      setStatus('applied');
      setMessage(summary);
      onChange({
        couponCode: d.code,
        appliedPromoCode: d.code,
        appliedDiscountSummary: summary,
        finalPriceMinor: d.finalAmountMinor,
      });
    } catch {
      setStatus('error');
      setMessage('Could not validate promo code. Please retry.');
    }
  };

  const handleClear = () => {
    setStatus('idle');
    setMessage(null);
    onChange({ couponCode: '', appliedPromoCode: undefined, appliedDiscountSummary: undefined, finalPriceMinor: undefined });
  };

  return (
    <div className="rounded-xl border border-border bg-card p-3.5 space-y-2">
      <label htmlFor="create-lib-promo-code" className="flex items-center gap-1.5 text-xs font-bold text-text-primary">
        <Tag size={14} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
        <span>Promo / Coupon Code (Optional)</span>
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <input
          id="create-lib-promo-code"
          type="text"
          maxLength={32}
          autoComplete="off"
          placeholder="e.g. WELCOME20"
          value={code}
          onChange={(e) => {
            const next = e.target.value.toUpperCase();
            if (status !== 'idle') { setStatus('idle'); setMessage(null); }
            onChange({
              couponCode: next,
              ...(selection.appliedPromoCode && next.trim() !== selection.appliedPromoCode
                ? { appliedPromoCode: undefined, appliedDiscountSummary: undefined, finalPriceMinor: undefined }
                : {}),
            });
          }}
          data-testid="superadmin_libraries_overview-create-promo-input"
          className="flex-1 min-w-44 min-h-11 rounded-xl border border-border-input bg-input px-3 py-2 text-xs font-mono uppercase text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        />
        <button
          type="button"
          disabled={status === 'applying' || !code.trim()}
          onClick={() => void handleApply()}
          data-testid="superadmin_libraries_overview-create-promo-apply"
          className="min-h-11 rounded-xl bg-primary hover:bg-primary-hover px-4 py-2 text-xs font-bold text-on-primary disabled:opacity-40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          {status === 'applying' ? 'Checking...' : 'Apply'}
        </button>
        {(selection.appliedPromoCode || code.trim()) && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear promo code"
            className="min-h-11 inline-flex items-center gap-1 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover cursor-pointer"
          >
            <X size={14} aria-hidden="true" />
            <span>Clear</span>
          </button>
        )}
      </div>
      {(message || selection.appliedDiscountSummary) && (
        <p
          role={status === 'error' ? 'alert' : 'status'}
          className={`text-xs font-medium ${status === 'error' ? 'text-danger-text' : 'text-success-text'}`}
        >
          {message ?? selection.appliedDiscountSummary}
        </p>
      )}
    </div>
  );
}
