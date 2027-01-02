'use client';
// RESPONSIBILITY: Modal dialog for reporting lost locker keys and imposing fine/penalties, directly resolving situations where students leave seat but keep or lose the locker key.
import type {
  ManagerLockerPolicy,
  ManagerLockersManagementSampleLocker as Locker,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/types/ManagerLockersManagementTypes';
import { formatManagerLockerInr, getManagerLockerCurrencySymbol } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/utils/ManagerLockersManagementCurrency';
import { AlertTriangle, KeyRound, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';

export interface ManagerLockersManagementLostKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
  locker: Locker | null;
  policy?: ManagerLockerPolicy | null;
  dialogRef?: React.Ref<HTMLDivElement>;
  onConfirmLostKey: (
    lockerId: string,
    fineAmount: number,
    deductFromDeposit: boolean,
    vacateNow: boolean,
    remarks?: string,
  ) => void;
}

export function ManagerLockersManagementLostKeyModal({
  isOpen,
  onClose,
  locker,
  policy = null,
  dialogRef,
  onConfirmLostKey,
}: ManagerLockersManagementLostKeyModalProps) {
  const defaultFine = policy ? policy.lostKeyFeeMinor / 100 : 0;
  const depositHeld = typeof locker?.heldDepositMinor === 'number' ? locker.heldDepositMinor / 100 : null;
  const hasHeldDeposit = depositHeld !== null && depositHeld > 0;
  const [fineAmount, setFineAmount] = useState<number>(defaultFine);
  const [deductFromDeposit, setDeductFromDeposit] = useState<boolean>(hasHeldDeposit);
  const [vacateNow, setVacateNow] = useState<boolean>(true);
  const [remarks, setRemarks] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      const nextFine = policy ? policy.lostKeyFeeMinor / 100 : 0;
      const nextDeposit = typeof locker?.heldDepositMinor === 'number' ? locker.heldDepositMinor / 100 : 0;
      setFineAmount(nextFine);
      setDeductFromDeposit(nextDeposit > 0 && nextFine <= nextDeposit);
      setVacateNow(true);
      setRemarks('');
    }
  }, [isOpen, locker?.lockerId, locker?.heldDepositMinor, policy]);

  if (!isOpen || !locker) return null;

  const canDeductFromDeposit = hasHeldDeposit && fineAmount <= depositHeld;
  const effectiveDeduct = canDeductFromDeposit && deductFromDeposit;
  const netRefund = depositHeld !== null && effectiveDeduct ? Math.max(0, depositHeld - fineAmount) : depositHeld;
  const keyTag = locker.keyNumber?.trim() || '—';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirmLostKey(locker.lockerId, fineAmount, effectiveDeduct, vacateNow, remarks.trim() || undefined);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="manager-lost-key-modal-title"
      className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 p-3 sm:p-4 overflow-y-auto backdrop-blur-sm motion-safe:animate-in fade-in"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-lg rounded-2xl border border-border bg-overlay p-5 sm:p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-danger-bg text-danger-text flex items-center justify-center shrink-0">
              <KeyRound size={20} />
            </div>
            <div>
              <h2 id="manager-lost-key-modal-title" className="text-base font-bold text-text-primary">
                Report Lost Key & Impose Fine
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Record lost key penalty and initiate lock re-keying for Locker #{locker.lockerId}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface motion-safe:transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Warning Banner */}
        <div className="p-3 rounded-xl bg-warning-bg border border-warning text-warning-text text-xs flex items-start gap-2.5">
          <AlertTriangle size={16} className="text-warning-text shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Student Seat / Plan Ended without Key Return</p>
            <p className="text-xs text-warning-text mt-0.5">
              Physical key <strong>{keyTag}</strong> was not deposited by <strong>{locker.assignedTo}</strong> ({locker.studentId || 'LIB'}). A standard replacement fine will be levied.
            </p>
          </div>
        </div>

        {/* Locker & Student Summary Bento */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 rounded-xl bg-surface border border-border text-xs">
          <div>
            <span className="text-xs text-text-secondary uppercase font-semibold block">Locker ID</span>
            <span className="font-mono font-bold text-text-primary">{locker.lockerId}</span>
          </div>
          <div>
            <span className="text-xs text-text-secondary uppercase font-semibold block">Key Number</span>
            <span className="font-mono font-bold text-text-primary">{keyTag}</span>
          </div>
          <div>
            <span className="text-xs text-text-secondary uppercase font-semibold block">Assigned Student</span>
            <span className="font-bold text-text-primary truncate block">{locker.assignedTo}</span>
          </div>
          <div>
            <span className="text-xs text-text-secondary uppercase font-semibold block">Escrow Deposit</span>
            <span className="font-bold text-success-text">{depositHeld !== null ? formatManagerLockerInr(depositHeld, true) : 'Not configured'}</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {/* Fine Penalty Input */}
          <div className="space-y-1.5">
            <label htmlFor="lost-key-fine-input" className="text-xs font-bold text-text-secondary uppercase tracking-wider block">
              Lost Key Fine Amount ({getManagerLockerCurrencySymbol()})
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-text-secondary">
                {getManagerLockerCurrencySymbol()}
              </span>
              <input
                id="lost-key-fine-input"
                name="fineAmount"
                data-testid="manager-lost-key-fine-input"
                type="number"
                min="0"
                step="10"
                value={fineAmount}
                placeholder="0"
                onChange={(e) => {
                  const raw = e.target.value;
                  setFineAmount(raw === '' ? 0 : Math.max(0, Number(raw) || 0));
                }}
                className="w-full min-h-11 pl-7 pr-3 rounded-xl border border-border bg-surface text-text-primary font-bold text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                required
              />
            </div>
            <p className="text-xs text-text-secondary">
              {policy
                ? `Configured replacement key fee from locker policy: ${formatManagerLockerInr(defaultFine)}.`
                : 'No locker policy configured yet. Enter the actual replacement fine amount.'}
            </p>
          </div>

          {/* Settlement Mode Selection */}
          <div className="p-3 rounded-xl border border-border bg-surface space-y-2 text-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-text-secondary block">
              Penalty Settlement Mode
            </span>
            <label className={`flex items-start gap-2.5 ${canDeductFromDeposit ? 'cursor-pointer' : 'opacity-60 cursor-not-allowed'}`}>
              <input id="lockersmanagementlostkeymodal_settlementmode_1"
                type="radio"
                name="settlementMode"
                disabled={!canDeductFromDeposit}
                checked={effectiveDeduct}
                onChange={() => setDeductFromDeposit(true)}
                className="mt-0.5 text-text-primary"
              />
              <div>
                <span className="font-bold text-text-primary block">
                  Deduct from Held Security Deposit ({hasHeldDeposit ? `${formatManagerLockerInr(depositHeld)} held` : 'No HELD deposit'})
                </span>
                <span className="text-xs text-text-secondary">
                  {!hasHeldDeposit
                    ? <>No active HELD security deposit found for this student. Fine will be added to pending dues.</>
                    : fineAmount > depositHeld
                      ? <>Fine ({formatManagerLockerInr(fineAmount)}) exceeds held deposit ({formatManagerLockerInr(depositHeld)}). Add to pending dues instead.</>
                      : <>{formatManagerLockerInr(fineAmount)} penalty deducted directly. Net refund payable to student: <strong>{formatManagerLockerInr(netRefund ?? 0, true)}</strong>.</>}
                </span>
              </div>
            </label>

            <label className="flex items-start gap-2.5 cursor-pointer pt-1">
              <input id="lockersmanagementlostkeymodal_settlementmode_2"
                type="radio"
                name="settlementMode"
                checked={!effectiveDeduct}
                onChange={() => setDeductFromDeposit(false)}
                className="mt-0.5 text-text-primary"
              />
              <div>
                <span className="font-bold text-text-primary block">
                  Add Lost Key Fine to Student&apos;s Pending Dues
                </span>
                <span className="text-xs text-text-secondary">
                  Charge {formatManagerLockerInr(fineAmount)} penalty directly to student profile. Full deposit remains unaffected.
                </span>
              </div>
            </label>
          </div>

          {/* Vacate immediately checkbox */}
          <div className="p-3 rounded-xl border border-border bg-surface text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                id="lost-key-vacate-checkbox"
                name="vacateNow"
                data-testid="manager-lost-key-vacate-checkbox"
                checked={vacateNow}
                onChange={(e) => setVacateNow(e.target.checked)}
                className="rounded border-border text-text-primary focus:ring-primary w-4 h-4 cursor-pointer"
              />
              <span className="text-text-primary font-medium">
                Vacate locker immediately and mark under Maintenance (for re-keying)
              </span>
            </label>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="lost-key-remarks-input" className="text-xs font-bold text-text-secondary uppercase tracking-wider block">
              Remarks (Optional)
            </label>
            <textarea
              id="lost-key-remarks-input"
              name="remarks"
              data-testid="manager-lost-key-remarks-input"
              rows={2}
              maxLength={255}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Note handover details or replacement lock reference..."
              className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface motion-safe:transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              data-testid="manager-confirm-lost-key-fine-btn"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-danger text-on-danger hover:opacity-90 shadow-sm motion-safe:transition-all cursor-pointer"
            >
              <KeyRound size={14} />
              <span>Apply Fine & Confirm</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
export default ManagerLockersManagementLostKeyModal;
