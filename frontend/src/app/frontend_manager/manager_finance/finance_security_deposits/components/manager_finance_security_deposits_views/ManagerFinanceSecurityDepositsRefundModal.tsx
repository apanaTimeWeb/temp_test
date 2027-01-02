'use client';

import type { ManagerFinanceSecurityDepositsSampleDeposit } from '@/app/frontend_manager/manager_finance/finance_security_deposits/types/ManagerFinanceSecurityDepositsComponentTypes';
import { formatDepositInr, getDepositCurrencySymbol } from '@/app/frontend_manager/manager_finance/finance_security_deposits/utils/ManagerFinanceSecurityDepositsHelpers';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { AlertTriangle, CheckCircle, ShieldCheck, Undo2, X } from 'lucide-react';
import React, { useEffect, useId, useRef, useState } from 'react';

export interface RefundDamageDeductionPayload {
  amountMajor: number;
  reason: string;
}

export interface ManagerFinanceSecurityDepositsRefundModalProps {
  refundTarget: ManagerFinanceSecurityDepositsSampleDeposit | null;
  onClose: () => void;
  refundMode: 'cash' | 'upi' | 'bank';
  onRefundModeChange: (mode: 'cash' | 'upi' | 'bank') => void;
  refundRef: string;
  onRefundRefChange: (ref: string) => void;
  onConfirmRefund: (e: React.FormEvent, damageDeduction?: RefundDamageDeductionPayload) => void;
}

function sanitizeDecimalInput(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const dotIndex = cleaned.indexOf('.');
  if (dotIndex === -1) return cleaned;
  return cleaned.slice(0, dotIndex + 1) + cleaned.slice(dotIndex + 1).replace(/\./g, '');
}

/** Accessible exit-clearance and deposit refund dialog with optional damage deduction payload. */
export default function ManagerFinanceSecurityDepositsRefundModal({
  refundTarget,
  onClose,
  refundMode,
  onRefundModeChange,
  refundRef,
  onRefundRefChange,
  onConfirmRefund,
}: ManagerFinanceSecurityDepositsRefundModalProps) {
  const titleId = useId();
  const damageAmountId = useId();
  const damageReasonId = useId();
  const refundRefId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [checklist, setChecklist] = useState({
    lockerKeyReturned: false,
    idCardReturned: false,
    assetsReturned: false,
    deskInspected: false,
    duesCleared: false,
  });
  const [hasDamageDeduction, setHasDamageDeduction] = useState(false);
  const [damageAmount, setDamageAmount] = useState('0');
  const [damageReason, setDamageReason] = useState('Property/Key damage inspection deduction');

  useModalScrollLock(Boolean(refundTarget));

  useEffect(() => {
    if (!refundTarget) return;
    setChecklist({
      lockerKeyReturned: false,
      idCardReturned: false,
      assetsReturned: false,
      deskInspected: false,
      duesCleared: false,
    });
    setHasDamageDeduction(false);
    setDamageAmount(
      typeof refundTarget.lostKeyFeeMajor === 'number' && refundTarget.lostKeyFeeMajor > 0
        ? String(refundTarget.lostKeyFeeMajor)
        : '0',
    );
    setDamageReason('Property/Key damage inspection deduction');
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
  }, [refundTarget, onClose]);

  if (!refundTarget) return null;

  const allCleared = Object.values(checklist).every(Boolean);
  const toggleCheck = (key: keyof typeof checklist) => setChecklist((prev) => ({ ...prev, [key]: !prev[key] }));
  const handleVerifyAll = () => setChecklist({ lockerKeyReturned: true, idCardReturned: true, assetsReturned: true, deskInspected: true, duesCleared: true });

  const parsedDamageAmount = damageAmount === '' || damageAmount === '.' ? NaN : Number(damageAmount);
  const remainingBalance = Math.max(0, refundTarget.depositAmount - (refundTarget.deductionAmount || 0));
  const damageInvalid = hasDamageDeduction && (!Number.isFinite(parsedDamageAmount) || parsedDamageAmount <= 0 || parsedDamageAmount > remainingBalance);
  const appliedDamage = hasDamageDeduction ? Math.max(0, Math.min(remainingBalance, Number.isFinite(parsedDamageAmount) ? parsedDamageAmount : 0)) : 0;
  const netRefundAmount = Math.max(0, remainingBalance - appliedDamage);

  const handleSubmit = (e: React.FormEvent) => {
    if (damageInvalid) {
      e.preventDefault();
      return;
    }
    const damagePayload = hasDamageDeduction && appliedDamage > 0
      ? { amountMajor: appliedDamage, reason: damageReason.trim() || 'Property/Key damage inspection deduction' }
      : undefined;
    onConfirmRefund(e, damagePayload);
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 backdrop-blur-sm p-4 motion-safe:animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      data-testid="manager-finance-exit-clearance-modal"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-md rounded-2xl border border-border bg-overlay p-6 shadow-dialog space-y-4 max-h-[90vh] overflow-y-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <Undo2 size={18} className="text-success-text" aria-hidden="true" />
            <h2 id={titleId} className="text-base font-bold text-text-primary">Exit Clearance &amp; Deposit Refund</h2>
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

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="p-3 bg-card rounded-xl border border-border space-y-1">
            <p className="text-xs text-text-secondary">Student Name</p>
            <p className="text-sm font-bold text-text-primary">{refundTarget.studentName} ({refundTarget.smartId})</p>
            <div className="flex justify-between text-xs pt-1 border-t border-border mt-1">
              <span className="text-text-secondary">Gross Deposit Held:</span>
              <span className="font-semibold text-text-primary">{formatDepositInr(refundTarget.depositAmount)}</span>
            </div>
            {refundTarget.deductionAmount > 0 && (
              <div className="flex justify-between text-xs text-danger-text">
                <span>Previous Deductions ({refundTarget.deductionReason}):</span>
                <span>- {formatDepositInr(refundTarget.deductionAmount)}</span>
              </div>
            )}
            {hasDamageDeduction && (
              <div className="flex justify-between text-xs text-danger-text">
                <span>Inspection Damage Deduction:</span>
                <span>- {formatDepositInr(appliedDamage)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-bold text-success-text pt-1 border-t border-border">
              <span>Net Refund Payable:</span>
              <span data-testid="net-refund-payable-amount">{formatDepositInr(netRefundAmount)}</span>
            </div>
          </div>

          <div className="p-3.5 bg-card rounded-xl border border-border space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-text-primary" aria-hidden="true" />
                <span>Mandatory Exit Clearance Checklist</span>
              </span>
              <button type="button" onClick={handleVerifyAll} className="min-h-11 px-2 text-xs font-semibold text-primary-text hover:underline cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
                Verify All
              </button>
            </div>

            <div className="space-y-2 text-xs">
              {([
                ['lockerKeyReturned', 'checklist-locker-key', 'Locker key surrendered & verified (or not allotted)'],
                ['idCardReturned', 'checklist-id-card', 'Physical ID / RFID access card returned to desk'],
                ['deskInspected', 'checklist-desk-inspected', 'Seat & study cubicle inspected (No physical/furniture damage)'],
                ['assetsReturned', 'checklist-assets-returned', 'Library study books & materials returned'],
                ['duesCleared', 'checklist-dues-cleared', 'All subscription dues and pending fines cleared'],
              ] as const).map(([key, testId, label]) => (
                <label key={key} className="flex items-center gap-2 cursor-pointer text-text-primary select-none">
                  <input id={`refund-checklist-${key}`} type="checkbox" name={key} data-testid={testId} checked={checklist[key]} onChange={() => toggleCheck(key)} className="rounded focus-visible:ring-2 focus-visible:ring-focus-ring w-4 h-4" />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            {!allCleared && (
              <p className="text-xs text-warning-text bg-warning-bg border border-warning p-2 rounded-lg flex items-center gap-1.5" role="alert">
                <AlertTriangle size={13} className="shrink-0" aria-hidden="true" />
                <span>All 5 checklist items must be physically verified before refund can be released.</span>
              </p>
            )}
          </div>

          <div className="p-3 bg-card rounded-xl border border-border space-y-2">
            <label className="flex items-center justify-between cursor-pointer select-none">
              <span className="text-xs font-semibold text-text-primary">Property Damage Deduction?</span>
              <input id="financesecuritydepositsrefundmodal_hasdamagededuction_2" type="checkbox" name="hasDamageDeduction" checked={hasDamageDeduction} onChange={(e) => setHasDamageDeduction(e.target.checked)} className="rounded focus-visible:ring-2 focus-visible:ring-focus-ring w-4 h-4" />
            </label>
            {hasDamageDeduction && (
              <div className="space-y-2 pt-2 border-t border-border text-xs">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor={damageAmountId} className="text-text-secondary">{`Deduction Amount (${getDepositCurrencySymbol()}):`}</label>
                  <input id={damageAmountId} name="damageAmount" type="text" inputMode="decimal" max={remainingBalance > 0 ? remainingBalance : undefined} value={damageAmount} onChange={(e) => setDamageAmount(sanitizeDecimalInput(e.target.value))} aria-invalid={damageInvalid} className="w-28 min-h-11 text-xs font-bold rounded border border-border bg-input px-2 py-1 text-right text-text-primary" />
                </div>
                {damageInvalid && (
                  <p role="alert" className="text-xs text-danger-text">{`Enter an amount between 0.01 and ${formatDepositInr(remainingBalance)}.`}</p>
                )}
                <label htmlFor={damageReasonId} className="sr-only">Reason for damage deduction</label>
                <input id={damageReasonId} name="damageReason" maxLength={250} type="text" value={damageReason} onChange={(e) => setDamageReason(e.target.value)} placeholder="Reason for damage deduction" className="w-full min-h-11 text-xs rounded border border-border bg-input px-2.5 py-1 text-text-primary" />
              </div>
            )}
          </div>

          <div>
            <span className="text-xs font-semibold text-text-primary block mb-1">Refund Payment Mode</span>
            <div className="grid grid-cols-3 gap-2">
              {([
                ['upi', 'UPI Transfer'],
                ['bank', 'Bank Transfer'],
                ['cash', 'Cash Counter'],
              ] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => onRefundModeChange(value)}
                  className={`min-h-11 py-2 px-1 text-xs font-semibold rounded-lg border text-center cursor-pointer motion-safe:transition-colors ${refundMode === value ? 'bg-primary text-on-primary border-primary' : 'bg-card text-text-secondary border-border'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {(refundMode === 'upi' || refundMode === 'bank') && (
            <div>
              <label htmlFor={refundRefId} className="text-xs font-semibold text-text-primary block mb-1">
                {refundMode === 'bank' ? 'Bank Transfer Reference (UTR / IMPS / NEFT)' : 'UPI Transaction Reference'}
              </label>
              <input
                id={refundRefId}
                name="refundRef"
                maxLength={120}
                type="text"
                className="mgr-input text-xs font-mono"
                placeholder={refundMode === 'bank' ? 'e.g. NEFT/2026/12345678' : 'e.g. UPI/2026/987123'}
                value={refundRef}
                onChange={(e) => onRefundRefChange(e.target.value)}
              />
            </div>
          )}

          <div className="flex justify-end gap-2.5 pt-3 border-t border-border">
            <button type="button" onClick={onClose} className="mgr-btn-ghost min-h-11 text-xs">Cancel</button>
            <button type="submit" disabled={!allCleared || damageInvalid} data-testid="confirm-deposit-refund-btn" className={`mgr-btn-primary min-h-11 text-xs flex items-center gap-1.5 motion-safe:transition-opacity ${!allCleared || damageInvalid ? 'opacity-50 cursor-not-allowed' : ''}`} title={!allCleared ? 'Please verify all clearance items with student before releasing refund' : undefined}>
              <CheckCircle size={14} aria-hidden="true" /> Confirm &amp; Release Refund
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
