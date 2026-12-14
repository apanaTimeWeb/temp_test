'use client';

import { ManagerFinancePaymentPromisesEditDetailsView } from '@/app/frontend_manager/manager_finance/finance_payment_promises/components/manager_finance_payment_promises_views/ManagerFinancePaymentPromisesEditDetailsView';
import { useManagerPaymentPromisesDialogFocus } from '@/app/frontend_manager/manager_finance/finance_payment_promises/hooks/ManagerFinancePaymentPromisesDialogFocus';
import { managerFinancePaymentPromiseEditSchema } from '@/app/frontend_manager/manager_finance/finance_payment_promises/schemas/ManagerFinancePaymentPromisesSchema';
import type { ManagerFinancePaymentPromisesPaymentPromiseSample } from '@/app/frontend_manager/manager_finance/finance_payment_promises/types/ManagerFinancePaymentPromisesTypes';
import { formatPromiseInr, getPromiseMajorUnits } from '@/app/frontend_manager/manager_finance/finance_payment_promises/utils/ManagerFinancePaymentPromisesHelpers';
import { AlertCircle, Calendar, CheckCircle, Edit3, Eye, IndianRupee, X } from 'lucide-react';
import React,{ useEffect,useRef,useState } from 'react';

export interface ManagerFinancePaymentPromisesEditModalProps {
  promise: ManagerFinancePaymentPromisesPaymentPromiseSample | null;
  mode?: 'details' | 'edit';
  formatCurrency?: (amount: number) => string;
  onClose: () => void;
  editAmount: string;
  onEditAmountChange: (amount: string) => void;
  editDate: string;
  onEditDateChange: (date: string) => void;
  editRemarks: string;
  onEditRemarksChange: (remarks: string) => void;
  onSavePromise: (e: React.FormEvent) => void;
  onSwitchToEdit?: () => void;
}

export default function ManagerFinancePaymentPromisesEditModal({
  promise,
  mode = 'edit',
  formatCurrency,
  onClose,
  editAmount,
  onEditAmountChange,
  editDate,
  onEditDateChange,
  editRemarks,
  onEditRemarksChange,
  onSavePromise,
  onSwitchToEdit,
}: ManagerFinancePaymentPromisesEditModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const [fieldErrors, setFieldErrors] = useState<{ amount?: string; date?: string }>({});

  useManagerPaymentPromisesDialogFocus(dialogRef, onClose, Boolean(promise));

  useEffect(() => {
    setFieldErrors({});
  }, [promise, mode]);

  if (!promise) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = managerFinancePaymentPromiseEditSchema.safeParse({
      amount: editAmount,
      expectedDate: editDate,
      remarks: editRemarks,
    });

    if (!result.success) {
      const errors: { amount?: string; date?: string } = {};
      for (const issue of result.error.issues) {
        if (issue.path[0] === 'amount') errors.amount = issue.message;
        if (issue.path[0] === 'expectedDate') errors.date = issue.message;
      }
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    onSavePromise(e);
  };

  const isDetails = mode === 'details';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-overlay-backdrop p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="promise-modal-title"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-dialog space-y-4 max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            {isDetails ? (
              <Eye size={18} className="text-text-primary" />
            ) : (
              <Edit3 size={18} className="text-text-primary" />
            )}
            <h2 id="promise-modal-title" className="text-base font-bold text-text-primary">
              {isDetails ? 'Payment Commitment Details' : 'Edit Payment Commitment'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-text-secondary hover:text-text-primary rounded-lg p-1 focus-visible:ring-2 focus-visible:ring-focus-ring outline-none cursor-pointer"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* View Mode (Details) */}
        {isDetails ? (
          <ManagerFinancePaymentPromisesEditDetailsView
            promise={promise}
            formatCurrency={formatCurrency}
            onClose={onClose}
            onSwitchToEdit={onSwitchToEdit}
          />
        ) : (
          /* Edit Mode */
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="p-3 bg-surface rounded-xl border border-border">
              <p className="text-xs text-text-secondary font-medium">Student</p>
              <p className="text-sm font-bold text-text-primary mt-0.5">{promise.studentName}</p>
              <p className="text-xs font-mono text-text-secondary mt-0.5">{promise.smartId}</p>
            </div>

            <div>
              <label htmlFor="edit-promised-amount" className="text-xs font-semibold text-text-primary block mb-1">
                Promised Amount (INR) *
              </label>
              <div className="relative">
                <IndianRupee size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
                <input maxLength={30}
                  id="edit-promised-amount"
                  name="promisedAmount"
                  type="number"
                  min="1"
                  required
                  aria-invalid={Boolean(fieldErrors.amount)}
                  aria-describedby={fieldErrors.amount ? 'edit-amount-error' : undefined}
                  className="mgr-input pl-8 text-xs font-mono font-bold w-full focus-visible:ring-2 focus-visible:ring-focus-ring"
                  value={editAmount}
                  onChange={(e) => onEditAmountChange(e.target.value)}
                />
              </div>
              {fieldErrors.amount && (
                <p id="edit-amount-error" role="alert" className="text-xs text-danger mt-1 flex items-center gap-1">
                  <AlertCircle size={11} /> {fieldErrors.amount}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="edit-expected-date" className="text-xs font-semibold text-text-primary block mb-1">
                Revised Expected Payment Date *
              </label>
              <input maxLength={30}
                id="edit-expected-date"
                name="expectedDate"
                type="date"
                required
                aria-invalid={Boolean(fieldErrors.date)}
                aria-describedby={fieldErrors.date ? 'edit-date-error' : undefined}
                className="mgr-input text-xs w-full focus-visible:ring-2 focus-visible:ring-focus-ring"
                value={editDate}
                onChange={(e) => onEditDateChange(e.target.value)}
              />
              {fieldErrors.date && (
                <p id="edit-date-error" role="alert" className="text-xs text-danger mt-1 flex items-center gap-1">
                  <AlertCircle size={11} /> {fieldErrors.date}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="edit-remarks" className="text-xs font-semibold text-text-primary block mb-1">
                Remarks & Student Reason <span className="font-normal text-xs text-text-secondary">(Optional)</span>
              </label>
              <textarea maxLength={1000}
                id="edit-remarks"
                name="remarks"
                rows={2}
                className="mgr-input text-xs resize-none w-full focus-visible:ring-2 focus-visible:ring-focus-ring"
                placeholder="e.g. Student requested 5-day grace period due to semester exam fee..."
                value={editRemarks}
                onChange={(e) => onEditRemarksChange(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-border">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-primary hover:bg-primary-hover text-text-primary-foreground shadow-xs motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              >
                <CheckCircle size={14} /> Save Commitment
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
