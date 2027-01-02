'use client';

import type { ManagerFinanceSecurityDepositsSampleDeposit } from '@/app/frontend_manager/manager_finance/finance_security_deposits/types/ManagerFinanceSecurityDepositsComponentTypes';
import { formatDepositInr } from '@/app/frontend_manager/manager_finance/finance_security_deposits/utils/ManagerFinanceSecurityDepositsHelpers';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { CheckCircle, IndianRupee, Minus, X } from 'lucide-react';
import React, { useEffect, useId, useRef } from 'react';

export interface ManagerFinanceSecurityDepositsDeductionModalProps {
  deductionTarget: ManagerFinanceSecurityDepositsSampleDeposit | null;
  onClose: () => void;
  deductionReason: string;
  onDeductionReasonChange: (reason: string) => void;
  deductionAmount: string;
  onDeductionAmountChange: (amount: string) => void;
  onConfirmDeduction: (e: React.FormEvent) => void;
}

/** Accessible deposit deduction dialog with Escape close and focus restoration. */
export default function ManagerFinanceSecurityDepositsDeductionModal({
  deductionTarget,
  onClose,
  deductionReason,
  onDeductionReasonChange,
  deductionAmount,
  onDeductionAmountChange,
  onConfirmDeduction,
}: ManagerFinanceSecurityDepositsDeductionModalProps) {
  const titleId = useId();
  const reasonId = useId();
  const amountId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

  useModalScrollLock(Boolean(deductionTarget));

  useEffect(() => {
    if (!deductionTarget) return;
    const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (prevFocus?.isConnected) prevFocus.focus();
    };
  }, [deductionTarget, onClose]);

  if (!deductionTarget) return null;

  const remainingBalance = Math.max(0, deductionTarget.depositAmount - (deductionTarget.deductionAmount || 0));
  const parsedAmount = deductionAmount.trim() === '' ? NaN : Number(deductionAmount);
  const amountError = deductionAmount.trim() !== '' && (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > remainingBalance)
    ? (parsedAmount > remainingBalance
      ? `Deduction cannot exceed remaining balance (${formatDepositInr(remainingBalance)}).`
      : 'Enter a valid deduction amount greater than 0.')
    : null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 p-4" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-md rounded-2xl border border-border bg-overlay p-6 shadow-dialog space-y-4 max-h-[90vh] overflow-y-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <Minus size={18} className="text-danger-text" aria-hidden="true" />
            <h2 id={titleId} className="text-base font-bold text-text-primary">Add Deposit Deduction</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={onConfirmDeduction} className="space-y-3.5">
          <div className="p-3 bg-card rounded-xl border border-border">
            <p className="text-xs text-text-secondary">Student Name</p>
            <p className="text-sm font-bold text-text-primary">{deductionTarget.studentName} ({deductionTarget.smartId})</p>
            <p className="text-xs text-text-secondary mt-1">
              Available Deposit:{' '}
              <strong>{formatDepositInr(remainingBalance)}</strong>
            </p>
          </div>

          <div>
            <label htmlFor={reasonId} className="text-xs font-semibold text-text-primary block mb-1">Deduction Reason *</label>
            <select
              id={reasonId}
              name="deductionReason"
              className="mgr-select text-xs"
              value={deductionReason}
              onChange={(e) => onDeductionReasonChange(e.target.value)}
            >
              <option value="Locker Key Lost">Locker Key Lost</option>
              <option value="Desk or Chair Damage">Desk or Chair Damage</option>
              <option value="Lost Library RFID Smart ID">Lost Library RFID Smart ID</option>
              <option value="Unpaid Late Overstay Fee">Unpaid Late Overstay Fee</option>
              <option value="Other">Other Specific Deduction</option>
            </select>
          </div>

          <div>
            <label htmlFor={amountId} className="text-xs font-semibold text-text-primary block mb-1">Deduction Amount (INR) *</label>
            <div className="relative">
              <IndianRupee size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
              <input
                id={amountId}
                name="deductionAmount"
                type="number"
                min="0.01"
                step="0.01"
                max={remainingBalance > 0 ? remainingBalance : undefined}
                required
                aria-invalid={Boolean(amountError)}
                className="mgr-input pl-8 text-xs font-mono font-bold"
                value={deductionAmount}
                onChange={(e) => onDeductionAmountChange(e.target.value)}
              />
            </div>
            {amountError && (
              <p role="alert" className="text-xs text-danger-text mt-1">{amountError}</p>
            )}
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-border">
            <button type="button" onClick={onClose} className="mgr-btn-ghost min-h-11 text-xs">Cancel</button>
            <button
              type="submit"
              disabled={Boolean(amountError)}
              className="min-h-11 inline-flex items-center justify-center gap-1.5 rounded-lg bg-danger text-on-danger px-4 py-2 text-xs font-semibold hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <CheckCircle size={14} aria-hidden="true" /> Apply Deduction
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
