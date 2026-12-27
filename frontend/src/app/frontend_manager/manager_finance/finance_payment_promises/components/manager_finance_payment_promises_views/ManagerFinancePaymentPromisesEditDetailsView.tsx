'use client';

import type { ManagerFinancePaymentPromisesPaymentPromiseSample } from '@/app/frontend_manager/manager_finance/finance_payment_promises/types/ManagerFinancePaymentPromisesTypes';
import { formatPromiseInr, promiseMinorToMajor } from '@/app/frontend_manager/manager_finance/finance_payment_promises/utils/ManagerFinancePaymentPromisesHelpers';
import { Calendar, Clock, Edit3 } from 'lucide-react';

interface ManagerFinancePaymentPromisesEditDetailsViewProps {
  promise: ManagerFinancePaymentPromisesPaymentPromiseSample;
  formatCurrency?: (amount: number) => string;
  onClose: () => void;
  onSwitchToEdit?: () => void;
}

export function ManagerFinancePaymentPromisesEditDetailsView({
  promise,
  formatCurrency,
  onClose,
  onSwitchToEdit,
}: ManagerFinancePaymentPromisesEditDetailsViewProps) {
  return (
    <div className="space-y-3.5 text-xs">
      <div className="p-3 bg-surface rounded-xl border border-border flex items-center justify-between">
        <div>
          <p className="text-text-secondary font-medium">Student</p>
          <p className="text-sm font-bold text-text-primary mt-0.5">{promise.studentName}</p>
          <p className="font-mono text-text-secondary text-xs">{promise.smartId}</p>
        </div>
        <span
          className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
            promise.status === 'fulfilled'
              ? 'bg-success-bg text-success-text border-success'
              : promise.status === 'overdue' || promise.status === 'broken'
              ? 'bg-danger-bg text-danger-text border-danger'
              : 'bg-warning-bg text-warning-text border-warning'
          }`}
        >
          {promise.status === 'fulfilled'
            ? 'Fulfilled'
            : promise.status === 'overdue'
            ? 'Overdue'
            : promise.status === 'broken'
            ? 'Broken'
            : 'Pending'}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="p-3 bg-surface rounded-xl border border-border">
          <span className="text-text-secondary block font-medium">Promised Amount</span>
          <span className="text-sm font-bold text-text-primary mt-0.5 block">
            {formatCurrency
              ? formatCurrency(promise.promisedAmount)
              : formatPromiseInr(promiseMinorToMajor(promise.promisedAmount))}
          </span>
        </div>
        <div className="p-3 bg-surface rounded-xl border border-border">
          <span className="text-text-secondary block font-medium">Expected Date</span>
          <span className="text-sm font-bold text-text-primary mt-0.5 flex items-center gap-1">
            <Calendar size={13} className="text-text-secondary" /> {promise.expectedDate}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="p-3 bg-surface rounded-xl border border-border">
          <span className="text-text-secondary block font-medium">Timeline Status</span>
          <span
            className={`font-semibold mt-0.5 flex items-center gap-1 ${
              promise.daysUntilDue < 0
                ? 'text-danger-text font-bold'
                : promise.daysUntilDue <= 2
                ? 'text-warning-text font-bold'
                : 'text-text-primary'
            }`}
          >
            <Clock size={13} className="text-text-secondary" />
            {promise.daysUntilDue === 0
              ? 'Due Today'
              : promise.daysUntilDue > 0
              ? `${promise.daysUntilDue} days remaining`
              : `${Math.abs(promise.daysUntilDue)} days overdue`}
          </span>
        </div>
        <div className="p-3 bg-surface rounded-xl border border-border">
          <span className="text-text-secondary block font-medium">Extension History</span>
          <span className="font-semibold text-text-primary mt-0.5 block">
            {promise.timesChanged > 0
              ? `Extended ${promise.timesChanged} time(s)`
              : 'Original date'}
          </span>
        </div>
      </div>

      {promise.remarks && (
        <div className="p-3 bg-surface rounded-xl border border-border">
          <span className="text-text-secondary block font-medium mb-0.5">Remarks / Reason</span>
          <p className="text-text-primary">{promise.remarks}</p>
        </div>
      )}

      <div className="flex justify-end gap-2.5 pt-3 border-t border-border">
        <button
          type="button"
          onClick={onClose}
          className="min-h-11 px-4 py-2 rounded-xl text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          Close
        </button>
        {promise.status !== 'fulfilled' && onSwitchToEdit && (
          <button
            type="button"
            onClick={onSwitchToEdit}
            className="min-h-11 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-primary hover:bg-primary-hover text-on-primary shadow-sm motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <Edit3 size={13} /> Edit Commitment
          </button>
        )}
      </div>
    </div>
  );
}
