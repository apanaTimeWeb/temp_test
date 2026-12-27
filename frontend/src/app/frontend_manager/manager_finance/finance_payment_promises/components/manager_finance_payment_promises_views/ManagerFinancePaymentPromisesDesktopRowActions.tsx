'use client';

import type { ManagerFinancePaymentPromisesPaymentPromiseSample } from '@/app/frontend_manager/manager_finance/finance_payment_promises/types/ManagerFinancePaymentPromisesTypes';
import { formatPromiseInr, promiseMinorToMajor } from '@/app/frontend_manager/manager_finance/finance_payment_promises/utils/ManagerFinancePaymentPromisesHelpers';
import { CheckCircle, Edit3, Eye, IndianRupee } from 'lucide-react';

interface ManagerFinancePaymentPromisesDesktopRowActionsProps {
  promise: ManagerFinancePaymentPromisesPaymentPromiseSample;
  paidOnLabel: string;
  formatDate: (date: string) => string;
  onMarkPaid: (p: ManagerFinancePaymentPromisesPaymentPromiseSample) => void;
  onCollectAmount?: (p: ManagerFinancePaymentPromisesPaymentPromiseSample) => void;
  onOpenEdit: (p: ManagerFinancePaymentPromisesPaymentPromiseSample) => void;
  onOpenView: (p: ManagerFinancePaymentPromisesPaymentPromiseSample) => void;
}

export function ManagerFinancePaymentPromisesDesktopRowActions({
  promise: p,
  paidOnLabel,
  formatDate,
  onMarkPaid,
  onCollectAmount,
  onOpenEdit,
  onOpenView,
}: ManagerFinancePaymentPromisesDesktopRowActionsProps) {
  if (p.status !== 'fulfilled') {
    return (
      <div className="flex items-center justify-end gap-1.5 flex-wrap">
        {onCollectAmount && (
          <button
            type="button"
            data-testid={`collect-amount-btn-${p.id}`}
            onClick={() => onCollectAmount(p)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-lg bg-primary text-on-primary hover:opacity-90 shadow-sm motion-safe:transition-opacity cursor-pointer focus-visible:ring-2 focus-visible:ring-focus-ring outline-none"
            title={`Open Fee Counter pre-filled with ${p.studentName} and ${formatPromiseInr(promiseMinorToMajor(p.promisedAmount))}`}
          >
            <IndianRupee size={11} /> Collect
          </button>
        )}
        <button
          type="button"
          onClick={() => onMarkPaid(p)}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-success hover:opacity-90 text-on-success shadow-sm motion-safe:transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-focus-ring outline-none"
          title="Mark payment promise as cleared"
        >
          <CheckCircle size={11} /> Mark Paid
        </button>
        {p.status !== 'overdue' && p.status !== 'broken' && (
          <button
            type="button"
            onClick={() => onOpenEdit(p)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border border-border bg-card hover:bg-surface-hover text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-focus-ring outline-none"
            title="Edit promise amount or expected date"
          >
            <Edit3 size={11} /> Edit
          </button>
        )}
        <button
          type="button"
          onClick={() => onOpenView(p)}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border border-border bg-card hover:bg-surface-hover text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-focus-ring outline-none"
          title="View commitment details"
        >
          <Eye size={11} /> View
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-end gap-2">
      <span className="fin-cell-subtext text-success-text font-medium">
        ✓ {paidOnLabel} {p.fulfilledDate ? formatDate(p.fulfilledDate) : '—'}
      </span>
      <button
        type="button"
        onClick={() => onOpenView(p)}
        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border border-border bg-card hover:bg-surface-hover text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-focus-ring outline-none"
        title="View commitment details"
      >
        <Eye size={11} /> View
      </button>
    </div>
  );
}
