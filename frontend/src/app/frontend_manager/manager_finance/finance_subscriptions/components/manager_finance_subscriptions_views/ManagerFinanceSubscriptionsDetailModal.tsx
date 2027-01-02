'use client';

import { MANAGER_FINANCE_SUBSCRIPTIONS_ROUTES } from '@/app/frontend_manager/manager_finance/finance_subscriptions/config/manager_finance_subscriptions.url_config';
import type { SubscriptionListRecord } from '@/app/frontend_manager/manager_finance/finance_subscriptions/types/ManagerFinanceSubscriptionsComponentTypes';
import { AlertCircle, AlertTriangle, ArrowUpRight, Clock, RefreshCw, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';

const STATUS_BADGE: Record<string, string> = {
  active: 'fin-badge fin-badge--success',
  expired: 'fin-badge fin-badge--danger',
  suspended: 'fin-badge fin-badge--warning',
  cancelled: 'fin-badge fin-badge--neutral',
};

export interface ManagerFinanceSubscriptionsDetailModalProps {
  subscription: SubscriptionListRecord | null;
  onClose: () => void;
  onRenewClick?: (sub: SubscriptionListRecord) => void;
  onCancelSubscription?: (sub: SubscriptionListRecord) => void;
  isCancelling?: boolean;
  formatDate: (date: string) => string;
  formatCurrency: (amount: number) => string;
}

/** Accessible subscription detail modal with renew and cancel triggers. */
export default function ManagerFinanceSubscriptionsDetailModal({
  subscription,
  onClose,
  onRenewClick,
  onCancelSubscription,
  isCancelling = false,
  formatDate,
  formatCurrency,
}: ManagerFinanceSubscriptionsDetailModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelCardRef = useRef<HTMLDivElement>(null);
  const [confirmingCancel, setConfirmingCancel] = useState(false);

  useEffect(() => {
    setConfirmingCancel(false);
  }, [subscription?.id]);

  useEffect(() => {
    if (confirmingCancel) cancelCardRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [confirmingCancel]);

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

  if (!subscription) return null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 p-4" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-lg rounded-2xl border border-border bg-overlay p-4 sm:p-6 shadow-dialog space-y-4 max-h-[90vh] overflow-y-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center border-b border-border pb-3">
          <div>
            <h3 id={titleId} className="text-xl font-bold text-text-primary">{subscription.studentName}</h3>
            <p className="text-xs font-mono text-text-secondary">{subscription.smartId} • {subscription.plan}</p>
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

        {subscription.due > 0 && (
          <div className="p-3 rounded-xl bg-danger-bg border border-danger text-danger-text text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
              <span><strong>Outstanding Due:</strong> {formatCurrency(subscription.due)} is unpaid for this plan.</span>
            </div>
            <Link href={MANAGER_FINANCE_SUBSCRIPTIONS_ROUTES.COLLECT_FEE} className="inline-flex items-center gap-1 font-semibold text-danger-text underline hover:no-underline shrink-0">
              Collect Fee <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
          </div>
        )}

        {subscription.status === 'expired' ? (
          <div className="p-3 rounded-xl bg-warning-bg border border-warning text-warning-text text-xs flex items-center gap-2">
            <Clock size={16} className="shrink-0" aria-hidden="true" />
            <span><strong>Plan Expired:</strong> Expired {Math.abs(subscription.daysLeft)} days ago ({formatDate(subscription.endDate)}).</span>
          </div>
        ) : subscription.daysLeft <= 7 ? (
          <div className="p-3 rounded-xl bg-warning-bg border border-warning text-warning-text text-xs flex items-center gap-2">
            <Clock size={16} className="shrink-0" aria-hidden="true" />
            <span><strong>Expiring Soon:</strong> Only {subscription.daysLeft} days remaining on this subscription cycle.</span>
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-card border border-border">
            <span className="text-text-secondary block">Shift &amp; Timing</span>
            <span className="font-bold text-text-primary text-sm mt-0.5 block">{subscription.shift}</span>
          </div>
          <div className="p-3 rounded-xl bg-card border border-border">
            <span className="text-text-secondary block">Subscription Status</span>
            <span className={`inline-block mt-1 ${STATUS_BADGE[subscription.status] || 'fin-badge'}`}>{subscription.status.toUpperCase()}</span>
          </div>
          <div className="p-3 rounded-xl bg-card border border-border">
            <span className="text-text-secondary block">Start Date</span>
            <span className="font-semibold text-text-primary">{formatDate(subscription.startDate)}</span>
          </div>
          <div className="p-3 rounded-xl bg-card border border-border">
            <span className="text-text-secondary block">End Date</span>
            <span className="font-semibold text-text-primary">
              {formatDate(subscription.endDate)} ({subscription.daysLeft < 0 ? `${Math.abs(subscription.daysLeft)} days overdue` : `${subscription.daysLeft} days remaining`})
            </span>
          </div>
          <div className="p-3 rounded-xl bg-card border border-border">
            <span className="text-text-secondary block">Base / Plan Fee</span>
            <span className="font-semibold text-text-primary">{formatCurrency(subscription.base)}</span>
          </div>
          <div className="p-3 rounded-xl bg-card border border-border">
            <span className="text-text-secondary block">Discount Applied</span>
            <span className="font-semibold text-warning-text">- {formatCurrency(subscription.discount)}</span>
          </div>
          <div className="p-3 rounded-xl bg-card border border-border">
            <span className="text-text-secondary block">Total Paid</span>
            <span className="font-bold text-success-text text-sm">{formatCurrency(subscription.paid)}</span>
          </div>
          <div className="p-3 rounded-xl bg-card border border-border">
            <span className="text-text-secondary block">Balance Due</span>
            <span className={`font-bold text-sm ${subscription.due > 0 ? 'text-danger-text' : 'text-text-primary'}`}>{formatCurrency(subscription.due)}</span>
          </div>
        </div>

        {confirmingCancel && onCancelSubscription && subscription.status !== 'cancelled' && (
          <div ref={cancelCardRef} role="alertdialog" aria-modal="false" aria-labelledby={`${titleId}-cancel`} data-testid="subscription-cancel-confirm-dialog" className="p-3.5 rounded-xl border border-danger bg-danger-bg space-y-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle size={18} className="text-danger-text shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0 space-y-1">
                <h4 id={`${titleId}-cancel`} className="text-xs font-bold text-danger-text">Confirm cancel subscription?</h4>
                <p className="text-xs text-text-primary leading-relaxed">
                  Cancel {subscription.plan} for {subscription.studentName} ({subscription.smartId})? Paid amount: {formatCurrency(subscription.paid)}. Balance due: {formatCurrency(subscription.due)}.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button type="button" disabled={isCancelling} data-testid="subscription-cancel-back-btn" onClick={() => setConfirmingCancel(false)} className="min-h-11 px-3.5 rounded-xl border border-border bg-card text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer disabled:opacity-50">
                Keep Active
              </button>
              <button type="button" disabled={isCancelling} data-testid="subscription-cancel-confirm-btn" onClick={() => onCancelSubscription(subscription)} className="min-h-11 px-3.5 rounded-xl bg-danger text-on-danger text-xs font-bold hover:opacity-90 cursor-pointer disabled:opacity-50">
                {isCancelling ? 'Cancelling...' : 'Confirm Cancel'}
              </button>
            </div>
          </div>
        )}

        <div className="flex justify-between items-center gap-2 pt-3 border-t border-border flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            {onRenewClick && (
              <button
                type="button"
                onClick={() => { const target = subscription; onClose(); onRenewClick(target); }}
                className="min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-success hover:opacity-90 text-on-success shadow-sm cursor-pointer motion-safe:transition-colors"
              >
                <RefreshCw size={13} aria-hidden="true" /> Renew This Plan
              </button>
            )}
            {onCancelSubscription && subscription.status !== 'cancelled' && !confirmingCancel && (
              <button
                type="button"
                disabled={isCancelling}
                data-testid="subscription-cancel-trigger-btn"
                onClick={() => setConfirmingCancel(true)}
                className="min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-danger-bg text-danger-text border border-danger hover:opacity-90 cursor-pointer disabled:opacity-50 motion-safe:transition-colors"
              >
                {isCancelling ? 'Cancelling...' : 'Cancel Subscription'}
              </button>
            )}
          </div>
          <button type="button" onClick={onClose} className="mgr-btn-ghost min-h-11 mgr-btn-sm ml-auto">Close</button>
        </div>
      </div>
    </div>
  );
}
