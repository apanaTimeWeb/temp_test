'use client';

import { ManagerFinanceSubscriptionsRenewDurationSelector } from '@/app/frontend_manager/manager_finance/finance_subscriptions/components/manager_finance_subscriptions_views/ManagerFinanceSubscriptionsRenewDurationSelector';
import type { SubscriptionListRecord } from '@/app/frontend_manager/manager_finance/finance_subscriptions/types/ManagerFinanceSubscriptionsComponentTypes';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { addMonths, format } from 'date-fns';
import { Calendar, Loader2, RefreshCw, User, X } from 'lucide-react';
import React, { useEffect, useId, useRef, useState } from 'react';

export type SubscriptionRecord = SubscriptionListRecord;

export interface ManagerFinanceSubscriptionsRenewModalProps {
  subscription: SubscriptionRecord | null;
  onClose: () => void;
  onRenewSubmit?: (
    id: string,
    body: { months: number; amountPaidMinor: number; discountMinor: number; paymentMode: string; referenceNo?: string },
  ) => Promise<SubscriptionRecord>;
  onRenewSuccess: (renewed: SubscriptionRecord, message: string) => void;
  formatDate: (date: string) => string;
  formatCurrency: (amount: number) => string;
}

const RENEWAL_DURATIONS = [
  { months: 1, label: '1 Month', discountPercent: 0 },
  { months: 3, label: '3 Months', discountPercent: 5, badge: '5% Off' },
  { months: 6, label: '6 Months', discountPercent: 10, badge: '10% Off' },
  { months: 12, label: '1 Year', discountPercent: 15, badge: '15% Off' },
];

const PAYMENT_MODES = ['UPI', 'Cash', 'Card', 'Bank Transfer'] as const;

function addMonthsToDate(dateStr: string, months: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  const base = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0, 0) : new Date(dateStr);
  const safeBase = Number.isNaN(base.getTime()) ? new Date() : base;
  return format(addMonths(safeBase, months), 'yyyy-MM-dd');
}

/** Accessible renewal dialog with duration selector, discount preview, and idempotent submit. */
export default function ManagerFinanceSubscriptionsRenewModal({
  subscription,
  onClose,
  onRenewSubmit,
  onRenewSuccess,
  formatDate,
  formatCurrency,
}: ManagerFinanceSubscriptionsRenewModalProps) {
  const titleId = useId();
  const modeId = useId();
  const refId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [selectedMonths, setSelectedMonths] = useState(1);
  const [paymentMode, setPaymentMode] = useState<string>('UPI');
  const [referenceNo, setReferenceNo] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useModalScrollLock(Boolean(subscription));

  useEffect(() => {
    if (!subscription) return;
    const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogRef.current?.focus();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (prevFocus?.isConnected) prevFocus.focus();
    };
  }, [subscription, onClose]);

  useEffect(() => {
    if (subscription) {
      setSelectedMonths(1);
      setPaymentMode('UPI');
      setReferenceNo('');
      setIsSubmitting(false);
    }
  }, [subscription]);

  if (!subscription) return null;

  const isExpired = subscription.daysLeft <= 0;
  const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const newStartDate = isExpired ? todayStr : subscription.endDate;
  const newEndDate = addMonthsToDate(newStartDate, selectedMonths);
  const daysAdded = selectedMonths * 30;
  const calculatedDaysLeft = isExpired ? daysAdded : subscription.daysLeft + daysAdded;
  const selectedDuration = RENEWAL_DURATIONS.find((d) => d.months === selectedMonths) || RENEWAL_DURATIONS[0];
  // Scale against actual plan cycle duration (prevents 6-mo plan * 12 = 72x overcharge, MG-P4-U19-B05).
  const cycleMonths = Math.max(1, Math.round((subscription.planDurationDays ?? 30) / 30));
  const cycleBaseMinor = Math.max(0, Number(subscription.planPriceMinor && subscription.planPriceMinor > 0 ? subscription.planPriceMinor : subscription.base) || 0);
  const grossTotalMinor = Math.round((cycleBaseMinor * selectedMonths) / cycleMonths);
  const discountMinor = Math.round((grossTotalMinor * selectedDuration.discountPercent) / 100);
  const netTotalMinor = grossTotalMinor - discountMinor;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cycleBaseMinor <= 0) return;
    setIsSubmitting(true);
    const renewedRecord: SubscriptionRecord = {
      ...subscription, startDate: newStartDate, endDate: newEndDate, daysLeft: calculatedDaysLeft,
      base: grossTotalMinor, discount: discountMinor, total: netTotalMinor, paid: netTotalMinor, due: 0, status: 'active',
    };
    try {
      const saved = onRenewSubmit
        ? await onRenewSubmit(String(subscription.id), {
            months: selectedMonths, amountPaidMinor: netTotalMinor, discountMinor,
            paymentMode: paymentMode.toUpperCase(), referenceNo: referenceNo.trim() || undefined,
          })
        : renewedRecord;
      onRenewSuccess(saved, `Subscription successfully renewed for ${subscription.studentName} for ${selectedDuration.label} until ${formatDate(saved.endDate || newEndDate)}!`);
      onClose();
    } catch {
      // Error feedback is handled by mutation hook.
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }} role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-lg rounded-2xl border border-border bg-overlay p-4 sm:p-6 shadow-dialog space-y-4 max-h-[90vh] overflow-y-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <div className="flex justify-between items-start border-b border-border pb-3">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-success-bg text-success-text flex items-center justify-center">
                <RefreshCw size={16} aria-hidden="true" />
              </div>
              <h3 id={titleId} className="text-lg font-bold text-text-primary">Renew Subscription Plan</h3>
            </div>
            <p className="text-xs text-text-secondary mt-1">Extend membership duration, apply discounts, and record renewal payment.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-text-primary p-1 rounded-lg hover:bg-surface-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            aria-label="Close modal"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="p-3.5 rounded-xl bg-card border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary-subtle text-primary-text flex items-center justify-center font-bold text-sm shrink-0">
              <User size={18} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h4 className="text-sm font-bold text-text-primary truncate">{subscription.studentName}</h4>
              <p className="text-xs text-text-secondary font-mono truncate">{subscription.smartId} • {subscription.plan} • {subscription.shift}</p>
            </div>
          </div>
          <div className="text-left sm:text-right shrink-0">
            <span className="text-xs text-text-secondary block">Current Expiry</span>
            <span className="text-xs font-semibold text-text-primary block">{formatDate(subscription.endDate)}</span>
            <span className={`text-xs block font-medium ${isExpired ? 'text-danger-text' : 'text-success-text'}`}>
              {isExpired ? `Expired ${Math.abs(subscription.daysLeft)} days ago` : `${subscription.daysLeft} days remaining`}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <ManagerFinanceSubscriptionsRenewDurationSelector durations={RENEWAL_DURATIONS} selectedMonths={selectedMonths} onSelectMonths={setSelectedMonths} />

          <div className="p-3 rounded-xl bg-card border border-border grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-text-secondary flex items-center gap-1"><Calendar size={12} aria-hidden="true" /> Renewal Start</span>
              <span className="font-semibold text-text-primary mt-0.5 block">{formatDate(newStartDate)}</span>
            </div>
            <div>
              <span className="text-text-secondary flex items-center gap-1"><Calendar size={12} className="text-success-text" aria-hidden="true" /> New Expiry Date</span>
              <span className="font-bold text-success-text mt-0.5 block">{formatDate(newEndDate)}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor={modeId} className="text-xs font-semibold text-text-primary block mb-1">Payment Mode <span className="text-danger-text">*</span></label>
              <select id={modeId} name="paymentMode" value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)} className="mgr-input text-xs w-full cursor-pointer" required>
                {PAYMENT_MODES.map((mode) => <option key={mode} value={mode}>{mode}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor={refId} className="text-xs font-semibold text-text-primary block mb-1">Txn / Receipt Ref</label>
              <input id={refId} name="referenceNo" maxLength={120} type="text" value={referenceNo} onChange={(e) => setReferenceNo(e.target.value)} placeholder="e.g. UPI-992123" className="mgr-input text-xs w-full font-mono" />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-card border border-border space-y-1.5 text-xs">
            <div className="flex justify-between text-text-secondary">
              <span>Gross Renewal Fee ({selectedDuration.label}):</span>
              <span>{formatCurrency(grossTotalMinor)}</span>
            </div>
            {discountMinor > 0 && (
              <div className="flex justify-between text-success-text font-medium">
                <span>Discount ({selectedDuration.discountPercent}% Off):</span>
                <span>- {formatCurrency(discountMinor)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-sm text-text-primary pt-2 border-t border-border">
              <span>Net Payable Amount:</span>
              <span className="text-success-text">{formatCurrency(netTotalMinor)}</span>
            </div>
          </div>

          {cycleBaseMinor <= 0 && (
            <p role="alert" className="rounded-lg border border-warning bg-warning-bg px-3 py-2 text-xs text-warning-text">
              Base plan price is not available for this subscription. Please assign a valid plan rate before renewing.
            </p>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <button type="button" onClick={onClose} disabled={isSubmitting} className="mgr-btn-ghost min-h-11 mgr-btn-sm cursor-pointer">Cancel</button>
            <button
              type="submit"
              disabled={isSubmitting || cycleBaseMinor <= 0}
              className="min-h-11 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-success hover:opacity-90 text-on-success shadow-sm cursor-pointer disabled:opacity-50 motion-safe:transition-colors"
            >
              {isSubmitting ? <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" /> : null}
              {isSubmitting ? 'Processing...' : 'Confirm & Renew Subscription'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
