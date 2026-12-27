'use client';
// RESPONSIBILITY: Accessible renewal checkout modal collecting payment mode, amount, discount, remark, and linked fine visibility (B04).

import { fetchManagerRenewalLinkedFine, fetchManagerRenewalPlans } from '@/app/frontend_manager/manager_finance/finance_renewals/api/manager_finance_renewals.api';
import { useManagerRenewalsDialogFocus } from '@/app/frontend_manager/manager_finance/finance_renewals/hooks/ManagerFinanceRenewalsDialogFocus';
import type { ManagerFinanceRenewalLinkedFine, ManagerFinanceRenewalPlanOption } from '@/app/frontend_manager/manager_finance/finance_renewals/schemas/ManagerFinanceRenewalsApiSchema';
import type { RenewalListRecord } from '@/app/frontend_manager/manager_finance/finance_renewals/types/ManagerFinanceRenewalsTypes';
import { formatRenewalMinorInr } from '@/app/frontend_manager/manager_finance/finance_renewals/utils/ManagerFinanceRenewalsActionHelpers';
import { RotateCcw, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';

function parseMajorToMinorSafe(raw: string): number | null {
  const cleaned = raw.trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(cleaned)) return null;
  const [whole, frac = ''] = cleaned.split('.');
  const minor = BigInt(whole) * 100n + BigInt(frac.padEnd(2, '0'));
  return minor > BigInt(Number.MAX_SAFE_INTEGER) ? null : Number(minor);
}

export interface RenewalCheckoutSubmission {
  id: string;
  studentName: string;
  planId?: string;
  amountPaidMinor: number;
  discountMinor: number;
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
  const [availablePlans, setAvailablePlans] = useState<ManagerFinanceRenewalPlanOption[]>([]);
  const [linkedFine, setLinkedFine] = useState<ManagerFinanceRenewalLinkedFine | null>(null);
  const [amountMajor, setAmountMajor] = useState('');
  const [discountMajor, setDiscountMajor] = useState('0');
  const [paymentMode, setPaymentMode] = useState<'CASH' | 'UPI' | 'CARD' | 'BANK'>('UPI');
  const [remark, setRemark] = useState('');
  const [includeLinkedFine, setIncludeLinkedFine] = useState(Boolean(linkedFineId));
  const [formError, setFormError] = useState<string | null>(null);

  const hasValidFine = Boolean(linkedFineId && /^[0-9a-f-]{36}$/i.test(linkedFineId));

  useEffect(() => {
    if (!member) return;
    setSelectedPlanId(member.planId ?? '');
    const defaultMinor = member.planPriceMinor && member.planPriceMinor > 0 ? member.planPriceMinor : member.due > 0 ? member.due : 0;
    setAmountMajor(defaultMinor > 0 ? (defaultMinor / 100).toFixed(defaultMinor % 100 === 0 ? 0 : 2) : '');
    setDiscountMajor('0');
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

  const selectedPlan = availablePlans.find((p) => p.id === selectedPlanId);
  const planPriceMinor = selectedPlan ? selectedPlan.priceMinor : (member.planPriceMinor ?? member.due ?? 0);
  const displayCurrency = selectedPlan?.currency || member.currency || '';
  const currencySuffix = displayCurrency ? ` (${displayCurrency})` : '';
  const amountPaidMinor = parseMajorToMinorSafe(amountMajor) ?? -1;
  const discountMinor = discountMajor.trim() === '' ? 0 : (parseMajorToMinorSafe(discountMajor) ?? -1);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
      planId: selectedPlanId || member.planId,
      amountPaidMinor,
      discountMinor,
      paymentMode,
      remark: remark.trim() || undefined,
      fineIds: includeLinkedFine && hasValidFine && linkedFineId ? [linkedFineId] : undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-page/80 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby={titleId} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={dialogRef} tabIndex={-1} className="w-full max-w-md rounded-2xl border border-border bg-overlay shadow-dialog overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-card">
          <div>
            <h2 id={titleId} className="text-base font-bold text-text-primary">Renew Membership</h2>
            <p className="text-xs text-text-secondary">
              {member.studentName} • {member.smartId} • {selectedPlan ? `${selectedPlan.name} (${selectedPlan.durationDays}d)` : member.plan}{currencySuffix}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover cursor-pointer">
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-card p-3 text-xs">
            <div><span className="text-text-secondary block">Plan Price</span><span className="font-semibold text-text-primary">{formatRenewalMinorInr(planPriceMinor)}</span></div>
            <div><span className="text-text-secondary block">Current Due</span><span className="font-semibold text-text-primary">{formatRenewalMinorInr(member.due)}</span></div>
          </div>

          {availablePlans.length > 0 && (
            <div>
              <label htmlFor={planIdSelectId} className="block text-xs font-semibold text-text-secondary mb-1">Plan / Duration</label>
              <select
                id={planIdSelectId}
                name="planId"
                value={selectedPlanId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setSelectedPlanId(nextId);
                  const nextPlan = availablePlans.find((p) => p.id === nextId);
                  if (nextPlan) {
                    const fineAdd = includeLinkedFine && linkedFine ? linkedFine.remainingMinor : 0;
                    const tot = nextPlan.priceMinor + fineAdd;
                    setAmountMajor((tot / 100).toFixed(tot % 100 === 0 ? 0 : 2));
                  }
                }}
                className="w-full min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                {availablePlans.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} — {p.durationDays} days ({formatRenewalMinorInr(p.priceMinor)})</option>
                ))}
              </select>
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

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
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
