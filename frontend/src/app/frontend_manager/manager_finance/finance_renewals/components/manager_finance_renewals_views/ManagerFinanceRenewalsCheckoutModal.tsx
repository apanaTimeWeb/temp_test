'use client';
// RESPONSIBILITY: Accessible renewal checkout modal collecting payment mode, amount, discount, remark, and linked fine visibility (B04).

import { fetchManagerRenewalLinkedFine, fetchManagerRenewalPlans } from '@/app/frontend_manager/manager_finance/finance_renewals/api/manager_finance_renewals.api';
import { useManagerRenewalsDialogFocus } from '@/app/frontend_manager/manager_finance/finance_renewals/hooks/ManagerFinanceRenewalsDialogFocus';
import type { ManagerFinanceRenewalLinkedFine, ManagerFinanceRenewalPlanOption } from '@/app/frontend_manager/manager_finance/finance_renewals/schemas/ManagerFinanceRenewalsApiSchema';
import type { RenewalListRecord } from '@/app/frontend_manager/manager_finance/finance_renewals/types/ManagerFinanceRenewalsTypes';
import { formatRenewalMinorInr } from '@/app/frontend_manager/manager_finance/finance_renewals/utils/ManagerFinanceRenewalsActionHelpers';
import { RotateCcw, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';

function getCurrencyDecimals(currency?: string | null): number {
  const c = (currency ?? 'INR').trim().toUpperCase();
  if (['JPY', 'KRW', 'VND', 'CLP', 'IDR', 'ISK', 'PYG', 'UGX'].includes(c)) return 0;
  if (['BHD', 'JOD', 'KWD', 'OMR', 'TND'].includes(c)) return 3;
  return 2;
}

function parseMajorToMinorSafe(raw: string, currency = 'INR'): number | null {
  const cleaned = raw.trim();
  const dec = getCurrencyDecimals(currency);
  const re = dec === 0 ? /^\d+$/ : new RegExp(`^\\d+(?:\\.\\d{1,${dec}})?$`);
  if (!re.test(cleaned)) return null;
  const [whole, frac = ''] = cleaned.split('.');
  const scale = 10n ** BigInt(dec);
  const minor = BigInt(whole) * scale + (dec === 0 ? 0n : BigInt(frac.padEnd(dec, '0')));
  return minor > BigInt(Number.MAX_SAFE_INTEGER) ? null : Number(minor);
}

const MANUAL_PLAN_VALUE = '__MANUAL__';
const MANUAL_DURATION_CHIPS: ReadonlyArray<number> = [15, 30, 60, 90, 180, 365];

function computeProRataMinor(monthlyMinor: number, days: number): number {
  if (monthlyMinor <= 0 || days <= 0) return 0;
  const computed = (BigInt(Math.round(monthlyMinor)) * BigInt(Math.trunc(days)) + 15n) / 30n;
  return computed > BigInt(Number.MAX_SAFE_INTEGER) ? Number.MAX_SAFE_INTEGER : Number(computed);
}

function formatMinorToMajorInput(minor: number, currency = 'INR'): string {
  if (minor <= 0) return '';
  const dec = getCurrencyDecimals(currency);
  const scale = 10 ** dec;
  return (minor / scale).toFixed(dec === 0 || minor % scale === 0 ? 0 : dec);
}

function getPlanShiftIncompatibilityReason(
  plan: ManagerFinanceRenewalPlanOption,
  memberShiftId: string | undefined,
): string | null {
  const mode = (plan.shiftSelectionMode || 'ALL_SHIFTS').toUpperCase();
  const bound = Array.isArray(plan.applicableShiftIds) ? plan.applicableShiftIds : [];
  if (bound.length === 0 || mode === 'ALL_SHIFTS') return null;
  if (!memberShiftId) return 'No shift assigned';
  if (mode === 'ALL_COMBO' && bound.length > 1) return 'Multi-shift combo only';
  if (!bound.includes(memberShiftId)) return 'Different shift required';
  return null;
}

export interface RenewalCheckoutSubmission {
  id: string;
  studentName: string;
  planId?: string;
  manualMode?: boolean;
  durationDays?: number;
  amountPaidMinor: number;
  discountMinor: number;
  couponCode?: string;
  paymentMode: 'CASH' | 'UPI' | 'CARD' | 'BANK';
  remark?: string;
  fineIds?: string[];
}

interface ManagerFinanceRenewalsCheckoutModalProps {
  member: RenewalListRecord | null;
  linkedFineId?: string;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (payload: RenewalCheckoutSubmission) => Promise<void>;
}

const PAYMENT_MODES: ReadonlyArray<'CASH' | 'UPI' | 'CARD' | 'BANK'> = ['CASH', 'UPI', 'CARD', 'BANK'];

export function ManagerFinanceRenewalsCheckoutModal({
  member,
  linkedFineId,
  isSubmitting,
  onClose,
  onConfirm,
}: ManagerFinanceRenewalsCheckoutModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const planIdSelectId = useId();
  const amountId = useId();
  const discountId = useId();
  const modeId = useId();
  const remarkId = useId();
  const fineCheckId = useId();

  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [manualDurationRaw, setManualDurationRaw] = useState<string>('30');
  const [availablePlans, setAvailablePlans] = useState<ManagerFinanceRenewalPlanOption[]>([]);
  const [linkedFine, setLinkedFine] = useState<ManagerFinanceRenewalLinkedFine | null>(null);
  const [amountMajor, setAmountMajor] = useState('');
  const [discountMajor, setDiscountMajor] = useState('0');
  const [couponCode, setCouponCode] = useState('');
  const [paymentMode, setPaymentMode] = useState<'CASH' | 'UPI' | 'CARD' | 'BANK'>('UPI');
  const [remark, setRemark] = useState('');
  const [includeLinkedFine, setIncludeLinkedFine] = useState(Boolean(linkedFineId));
  const [formError, setFormError] = useState<string | null>(null);
  const durationInputId = useId();
  const couponInputId = useId();

  const hasValidFine = Boolean(linkedFineId && /^[0-9a-f-]{36}$/i.test(linkedFineId));

  useEffect(() => {
    if (!member) return;
    const isInitiallyManual = !member.planId;
    setSelectedPlanId(isInitiallyManual ? MANUAL_PLAN_VALUE : (member.planId ?? MANUAL_PLAN_VALUE));
    setManualDurationRaw('30');
    const shiftMonthly = member.shiftMonthlyPriceMinor ?? 0;
    const defaultMinor = isInitiallyManual
      ? (shiftMonthly > 0 ? computeProRataMinor(shiftMonthly, 30) : (member.due > 0 ? member.due : 0))
      : (member.planPriceMinor && member.planPriceMinor > 0 ? member.planPriceMinor : member.due > 0 ? member.due : 0);
    setAmountMajor(formatMinorToMajorInput(defaultMinor, member.currency));
    setDiscountMajor('0');
    setCouponCode('');
    setPaymentMode('UPI');
    setRemark('');
    setIncludeLinkedFine(Boolean(linkedFineId));
    setLinkedFine(null);
    setFormError(null);
    let active = true;
    void fetchManagerRenewalPlans().then((res) => { if (active && res.success) setAvailablePlans(res.data); });
    if (hasValidFine && linkedFineId) {
      void fetchManagerRenewalLinkedFine(linkedFineId).then((res) => { if (active && res.success) setLinkedFine(res.data); });
    }
    return () => { active = false; };
  }, [member, linkedFineId, hasValidFine]);

  useManagerRenewalsDialogFocus(dialogRef, onClose, Boolean(member));

  if (!member) return null;

  const isManualMode = selectedPlanId === MANUAL_PLAN_VALUE;
  const parsedDurationDays = /^\d+$/.test(manualDurationRaw.trim()) ? Number(manualDurationRaw.trim()) : 0;
  const validDurationDays = parsedDurationDays >= 1 && parsedDurationDays <= 3650 ? parsedDurationDays : 0;
  const selectedPlan = !isManualMode ? availablePlans.find((p) => p.id === selectedPlanId) : undefined;
  const selectedPlanBlockedReason = selectedPlan ? getPlanShiftIncompatibilityReason(selectedPlan, member.shiftId) : null;
  const manualProRataMinor = isManualMode && validDurationDays > 0 && (member.shiftMonthlyPriceMinor ?? 0) > 0
    ? computeProRataMinor(member.shiftMonthlyPriceMinor ?? 0, validDurationDays)
    : 0;
  const planPriceMinor = isManualMode
    ? manualProRataMinor
    : (selectedPlan ? selectedPlan.priceMinor : (member.planPriceMinor ?? member.due ?? 0));
  const selectedSavingsMinor = selectedPlan?.comparePriceMinor && selectedPlan.comparePriceMinor > selectedPlan.priceMinor
    ? selectedPlan.comparePriceMinor - selectedPlan.priceMinor
    : 0;
  const displayCurrency = selectedPlan?.currency || member.currency || '';
  const currencySuffix = displayCurrency ? ` (${displayCurrency})` : '';
  const amountPaidMinor = parseMajorToMinorSafe(amountMajor, displayCurrency || 'INR') ?? -1;
  const discountMinor = discountMajor.trim() === '' ? 0 : (parseMajorToMinorSafe(discountMajor, displayCurrency || 'INR') ?? -1);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isManualMode && validDurationDays < 1) {
      setFormError('Enter a valid duration between 1 and 3650 days.');
      return;
    }
    if (!isManualMode && selectedPlanBlockedReason) {
      setFormError(`Selected plan cannot be applied (${selectedPlanBlockedReason}). Choose a matching plan or Manual / Without Plan.`);
      return;
    }
    if (!isManualMode && !selectedPlanId) {
      setFormError('Select an active plan or choose Manual / Without Plan.');
      return;
    }
    if (amountPaidMinor < 1) {
      setFormError('Enter a valid payment amount greater than zero (up to 2 decimal places).');
      return;
    }
    if (discountMinor < 0 || (planPriceMinor > 0 && discountMinor > planPriceMinor)) {
      setFormError('Discount must be between 0 and the plan price.');
      return;
    }
    setFormError(null);
    await onConfirm({
      id: String(member.id),
      studentName: member.studentName,
      ...(isManualMode ? { manualMode: true, durationDays: validDurationDays } : { planId: selectedPlanId }),
      amountPaidMinor,
      discountMinor,
      ...(couponCode.trim() ? { couponCode: couponCode.trim().toUpperCase() } : {}),
      paymentMode,
      remark: remark.trim() || undefined,
      fineIds: includeLinkedFine && hasValidFine && linkedFineId ? [linkedFineId] : undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-page/80 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby={titleId} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={dialogRef} tabIndex={-1} className="w-full max-w-md max-h-[90vh] flex flex-col rounded-2xl border border-border bg-overlay shadow-dialog overflow-hidden">
        <div className="shrink-0 flex items-center justify-between px-5 py-4 border-b border-border bg-card">
          <div>
            <h2 id={titleId} className="text-base font-bold text-text-primary">Renew Membership</h2>
            <p className="text-xs text-text-secondary">
              {member.studentName} • {member.smartId} • {isManualMode ? `Manual (${validDurationDays || '—'}d)` : selectedPlan ? `${selectedPlan.name} (${selectedPlan.durationDays}d)` : member.plan}{currencySuffix}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover cursor-pointer">
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4">
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-card p-3 text-xs">
            <div>
              <span className="text-text-secondary block">{isManualMode ? 'Estimated Pro-Rata' : 'Plan Price'}</span>
              <span className="font-semibold text-text-primary">{formatRenewalMinorInr(planPriceMinor)}</span>
              {selectedSavingsMinor > 0 && (
                <span className="ms-1.5 inline-flex items-center rounded-md bg-success-bg px-1.5 py-0.5 text-xs font-semibold text-success-text">
                  Save {formatRenewalMinorInr(selectedSavingsMinor)}
                </span>
              )}
            </div>
            <div><span className="text-text-secondary block">Current Due</span><span className="font-semibold text-text-primary">{formatRenewalMinorInr(member.due)}</span></div>
          </div>

          <div>
            <label htmlFor={planIdSelectId} className="block text-xs font-semibold text-text-secondary mb-1">Plan / Duration</label>
            <select
              id={planIdSelectId}
              name="planId"
              value={selectedPlanId}
              onChange={(e) => {
                const nextId = e.target.value;
                setSelectedPlanId(nextId);
                setFormError(null);
                const fineAdd = includeLinkedFine && linkedFine ? linkedFine.remainingMinor : 0;
                if (nextId === MANUAL_PLAN_VALUE) {
                  const days = validDurationDays > 0 ? validDurationDays : 30;
                  const base = computeProRataMinor(member.shiftMonthlyPriceMinor ?? 0, days);
                  if (base > 0) setAmountMajor(formatMinorToMajorInput(base + fineAdd));
                  return;
                }
                const nextPlan = availablePlans.find((p) => p.id === nextId);
                if (nextPlan) {
                  setAmountMajor(formatMinorToMajorInput(nextPlan.priceMinor + fineAdd));
                }
              }}
              className="w-full min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <option value={MANUAL_PLAN_VALUE}>Manual / Without Plan (Custom Days)</option>
              {availablePlans.map((p) => {
                const blockedReason = getPlanShiftIncompatibilityReason(p, member.shiftId);
                const savings = p.comparePriceMinor && p.comparePriceMinor > p.priceMinor ? p.comparePriceMinor - p.priceMinor : 0;
                const savingsLabel = savings > 0 ? ` — Save ${formatRenewalMinorInr(savings)}` : '';
                const disabledLabel = blockedReason ? ` [${blockedReason}]` : '';
                return (
                  <option key={p.id} value={p.id} disabled={Boolean(blockedReason)}>
                    {p.name} — {p.durationDays} days ({formatRenewalMinorInr(p.priceMinor)}){savingsLabel}{disabledLabel}
                  </option>
                );
              })}
            </select>
            {selectedPlanBlockedReason && (
              <p className="mt-1 text-xs text-warning-text">
                Current plan cannot be renewed as-is ({selectedPlanBlockedReason}). Please choose a matching plan or Manual / Without Plan.
              </p>
            )}
          </div>

          {isManualMode && (
            <div className="space-y-2 rounded-xl border border-border bg-card p-3">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor={durationInputId} className="block text-xs font-semibold text-text-secondary">Duration (Days)</label>
                <span className="text-xs text-text-secondary">
                  Shift: <strong className="text-text-primary">{member.shift || '—'}</strong>
                  {(member.shiftMonthlyPriceMinor ?? 0) > 0 ? ` (${formatRenewalMinorInr(member.shiftMonthlyPriceMinor ?? 0)}/30d)` : ''}
                </span>
              </div>
              <input
                id={durationInputId}
                name="durationDays"
                type="text"
                inputMode="numeric"
                maxLength={4}
                placeholder="e.g. 30"
                value={manualDurationRaw}
                onChange={(e) => {
                  const cleaned = e.target.value.replace(/\D/g, '');
                  setManualDurationRaw(cleaned);
                  const days = /^\d+$/.test(cleaned) ? Number(cleaned) : 0;
                  if (days >= 1 && days <= 3650 && (member.shiftMonthlyPriceMinor ?? 0) > 0) {
                    const fineAdd = includeLinkedFine && linkedFine ? linkedFine.remainingMinor : 0;
                    setAmountMajor(formatMinorToMajorInput(computeProRataMinor(member.shiftMonthlyPriceMinor ?? 0, days) + fineAdd));
                  }
                }}
                className="w-full min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
              <div className="flex flex-wrap gap-1.5">
                {MANUAL_DURATION_CHIPS.map((days) => {
                  const active = validDurationDays === days;
                  return (
                    <button
                      key={days}
                      type="button"
                      onClick={() => {
                        setManualDurationRaw(String(days));
                        if ((member.shiftMonthlyPriceMinor ?? 0) > 0) {
                          const fineAdd = includeLinkedFine && linkedFine ? linkedFine.remainingMinor : 0;
                          setAmountMajor(formatMinorToMajorInput(computeProRataMinor(member.shiftMonthlyPriceMinor ?? 0, days) + fineAdd));
                        }
                      }}
                      className={`min-h-11 min-w-11 px-3 rounded-lg text-xs font-semibold border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${active ? 'bg-primary text-on-primary border-primary' : 'bg-input text-text-secondary border-border hover:bg-surface-hover'}`}
                    >
                      {days}d
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor={amountId} className="block text-xs font-semibold text-text-secondary mb-1">Amount Paid{currencySuffix}</label>
              <input id={amountId} name="amountPaid" type="number" step="0.01" min="0.01" required value={amountMajor} onChange={(e) => setAmountMajor(e.target.value)} className="w-full min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" />
            </div>
            <div>
              <label htmlFor={discountId} className="block text-xs font-semibold text-text-secondary mb-1">Discount{currencySuffix}</label>
              <input id={discountId} name="discount" type="number" step="0.01" min="0" value={discountMajor} onChange={(e) => setDiscountMajor(e.target.value)} className="w-full min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" />
            </div>
          </div>

          <div>
            <label htmlFor={modeId} className="block text-xs font-semibold text-text-secondary mb-1">Payment Mode</label>
            <select id={modeId} name="paymentMode" value={paymentMode} onChange={(e) => setPaymentMode(e.target.value as 'CASH' | 'UPI' | 'CARD' | 'BANK')} className="w-full min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
              {PAYMENT_MODES.map((m) => (<option key={m} value={m}>{m}</option>))}
            </select>
          </div>

          <div>
            <label htmlFor={couponInputId} className="block text-xs font-semibold text-text-secondary mb-1">Promo / Coupon Code (optional)</label>
            <input
              id={couponInputId}
              name="couponCode"
              type="text"
              maxLength={40}
              placeholder="e.g. SAVE10"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              className="w-full min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-sm font-mono uppercase text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
            <p className="mt-1 text-xs text-text-secondary">Validated server-side on confirm against active branch coupons.</p>
          </div>

          <div>
            <label htmlFor={remarkId} className="block text-xs font-semibold text-text-secondary mb-1">Remark (optional)</label>
            <input id={remarkId} name="remark" type="text" maxLength={255} value={remark} onChange={(e) => setRemark(e.target.value)} className="w-full min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" />
          </div>

          {hasValidFine && linkedFineId && (
            <label className="flex items-start gap-2 rounded-xl border border-warning bg-warning-bg p-3 text-xs text-warning-text cursor-pointer">
              <input id={fineCheckId} type="checkbox" name="includeLinkedFine" checked={includeLinkedFine} onChange={(e) => setIncludeLinkedFine(e.target.checked)} className="mt-0.5" />
              <span>
                Settle linked fine <span className="font-mono font-semibold">{linkedFineId}</span>
                {linkedFine ? <> ({linkedFine.fineType}: <strong>{formatRenewalMinorInr(linkedFine.remainingMinor)}</strong>)</> : null} with this payment. Ensure Amount Paid covers the open fine balance plus renewal fee.
              </span>
            </label>
          )}

          {formError && <p role="alert" className="text-xs font-semibold text-danger-text">{formError}</p>}
          </div>

          <div className="shrink-0 flex items-center justify-end gap-2 px-5 py-3.5 border-t border-border bg-card">
            <button type="button" onClick={onClose} className="min-h-11 px-4 py-2 rounded-xl text-xs font-semibold text-text-secondary hover:bg-surface-hover cursor-pointer">Cancel</button>
            <button type="submit" disabled={isSubmitting} data-testid="manager_finance_renewals-checkout-submit" className="min-h-11 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-success text-on-success hover:opacity-90 disabled:opacity-50 cursor-pointer">
              <RotateCcw size={14} strokeWidth={2} />
              <span>{isSubmitting ? 'Renewing...' : 'Confirm Renewal'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
