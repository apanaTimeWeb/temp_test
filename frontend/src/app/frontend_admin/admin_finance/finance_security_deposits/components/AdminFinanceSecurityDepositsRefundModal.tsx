'use client';

import type { AdminFinanceSecurityDeposit } from '@/app/frontend_admin/admin_finance/finance_security_deposits/types/AdminFinanceSecurityDepositsTypes';
import { formatAdminFinanceSecurityDepositsCurrency } from '@/app/frontend_admin/admin_finance/finance_security_deposits/utils/formatAdminFinanceSecurityDepositsCurrency';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { Armchair, CheckCircle, ShieldCheck, Undo2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

export interface AdminFinanceSecurityDepositsRefundModalProps {
  refundTarget: AdminFinanceSecurityDeposit | null;
  onClose: () => void;
  refundMode: 'cash' | 'upi' | 'bank';
  onRefundModeChange: (mode: 'cash' | 'upi' | 'bank') => void;
  refundRef: string;
  onRefundRefChange: (ref: string) => void;
  onConfirmRefund: (e: React.FormEvent) => void;
}

export function AdminFinanceSecurityDepositsRefundModal({
  refundTarget,
  onClose,
  refundMode,
  onRefundModeChange,
  refundRef,
  onRefundRefChange,
  onConfirmRefund,
}: AdminFinanceSecurityDepositsRefundModalProps) {
  const t = useTranslations('ADMIN_FINANCE_SECURITY_DEPOSITS');
  const tl = (k: string, f: string, v?: Record<string, string | number>) => (typeof t.has === 'function' && t.has(k) ? t(k, v) : f);
  const [checklist, setChecklist] = useState({
    lockerKeyReturned: false,
    idCardReturned: false,
    assetsReturned: false,
    deskInspected: false,
    duesCleared: false,
  });

  if (!refundTarget) return null;

  const currency = refundTarget.currency ?? 'INR';
  const allCleared = Object.values(checklist).every(Boolean);

  const toggleCheck = (key: keyof typeof checklist) => {
    setChecklist((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleVerifyAll = () => {
    setChecklist({
      lockerKeyReturned: true,
      idCardReturned: true,
      assetsReturned: true,
      deskInspected: true,
      duesCleared: true,
    });
  };

  const netRefundAmount = Math.max(0, refundTarget.depositAmount - (refundTarget.deductionAmount || 0));
  const netFormatted = formatAdminFinanceSecurityDepositsCurrency(netRefundAmount, 0, currency);

  return (
    <Dialog open={Boolean(refundTarget)} onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
      <DialogContent
        data-testid="admin-finance-exit-clearance-modal"
        className="w-full max-w-md rounded-2xl border border-border bg-overlay p-6 shadow-dialog space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-success-bg text-success-text border border-success">
              <Undo2 size={18} aria-hidden="true" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-text-primary">
                {tl('REFUND_MODAL_TITLE', 'Exit Clearance & Deposit Refund')}
              </DialogTitle>
              <p className="text-xs text-text-secondary">
                {tl('REFUND_MODAL_SUBTITLE', 'Verify library clearance before releasing escrow deposit.')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tl('CLOSE_DIALOG', 'Close dialog')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center text-text-secondary hover:text-text-primary p-1.5 rounded-lg hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-colors"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={onConfirmRefund} className="space-y-4">
          <div className="p-3.5 bg-surface-highlight rounded-xl border border-border space-y-1.5 text-xs">
            <div className="flex justify-between items-center">
              <div>
                <p className="font-bold text-text-primary">{refundTarget.studentName}</p>
                <p className="font-mono text-text-secondary text-xs">{refundTarget.smartId}</p>
              </div>
              <span className="inline-flex items-center gap-1 font-mono px-2 py-0.5 rounded bg-card border border-border text-text-primary font-bold">
                <Armchair size={11} aria-hidden="true" />
                {tl('SEAT_LABEL', 'Seat')} {refundTarget.seat || 'N/A'}
              </span>
            </div>

            <div className="flex justify-between pt-2 border-t border-border">
              <span className="text-text-secondary">{tl('GROSS_DEPOSIT_HELD', 'Gross Deposit Held:')}</span>
              <span className="font-bold text-text-primary tabular-nums">
                {formatAdminFinanceSecurityDepositsCurrency(refundTarget.depositAmount, 0, currency)}
              </span>
            </div>

            {refundTarget.deductionAmount > 0 && (
              <div className="flex justify-between text-danger-text">
                <span>{tl('PREVIOUS_DEDUCTIONS', `Previous Deductions (${refundTarget.deductionReason}):`, { reason: refundTarget.deductionReason || '' })}</span>
                <span className="tabular-nums">- {formatAdminFinanceSecurityDepositsCurrency(refundTarget.deductionAmount, 0, currency)}</span>
              </div>
            )}

            <div className="flex justify-between text-sm font-extrabold text-success-text pt-1.5 border-t border-border">
              <span>{tl('NET_REFUND_PAYABLE', 'Net Refund Payable:')}</span>
              <span data-testid="net-refund-payable-amount" className="tabular-nums">
                {netFormatted}
              </span>
            </div>
          </div>

          <div className="space-y-2 border border-border p-3.5 rounded-xl bg-card">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-text-primary flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-success-text" aria-hidden="true" />
                {tl('EXIT_CHECKLIST_TITLE', 'Exit Clearance Checklist')}
              </span>
              <button
                type="button"
                onClick={handleVerifyAll}
                className="min-h-11 px-2 rounded-lg text-xs font-semibold text-primary-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              >
                {tl('CHECK_ALL_BTN', 'Check All')}
              </button>
            </div>

            <div className="space-y-1 text-xs text-text-primary">
              <label className="flex min-h-11 items-center gap-2.5 px-1 cursor-pointer hover:text-primary-text">
                <input id="adm-finance-security-deposits-refund-modal-checkbox-5" name="adm-finance-security-deposits-refund-modal-checkbox-5"
                  type="checkbox"
                  checked={checklist.lockerKeyReturned}
                  onChange={() => toggleCheck('lockerKeyReturned')}
                  className="rounded border-border text-primary-text focus-visible:ring-2 focus-visible:ring-focus-ring w-4 h-4 shrink-0"
                />
                <span>{tl('CHECK_LOCKER_KEY', 'Locker key returned intact')}</span>
              </label>

              <label className="flex min-h-11 items-center gap-2.5 px-1 cursor-pointer hover:text-primary-text">
                <input id="adm-finance-security-deposits-refund-modal-checkbox-4" name="adm-finance-security-deposits-refund-modal-checkbox-4"
                  type="checkbox"
                  checked={checklist.idCardReturned}
                  onChange={() => toggleCheck('idCardReturned')}
                  className="rounded border-border text-primary-text focus-visible:ring-2 focus-visible:ring-focus-ring w-4 h-4 shrink-0"
                />
                <span>{tl('CHECK_ID_CARD', 'Smart RFID Member ID card surrendered')}</span>
              </label>

              <label className="flex min-h-11 items-center gap-2.5 px-1 cursor-pointer hover:text-primary-text">
                <input id="adm-finance-security-deposits-refund-modal-checkbox-3" name="adm-finance-security-deposits-refund-modal-checkbox-3"
                  type="checkbox"
                  checked={checklist.assetsReturned}
                  onChange={() => toggleCheck('assetsReturned')}
                  className="rounded border-border text-primary-text focus-visible:ring-2 focus-visible:ring-focus-ring w-4 h-4 shrink-0"
                />
                <span>{tl('CHECK_ASSETS', 'Borrowed books / chargers / property returned')}</span>
              </label>

              <label className="flex min-h-11 items-center gap-2.5 px-1 cursor-pointer hover:text-primary-text">
                <input id="adm-finance-security-deposits-refund-modal-checkbox-2" name="adm-finance-security-deposits-refund-modal-checkbox-2"
                  type="checkbox"
                  checked={checklist.deskInspected}
                  onChange={() => toggleCheck('deskInspected')}
                  className="rounded border-border text-primary-text focus-visible:ring-2 focus-visible:ring-focus-ring w-4 h-4 shrink-0"
                />
                <span>{tl('CHECK_DESK', 'Study desk inspected without damage')}</span>
              </label>

              <label className="flex min-h-11 items-center gap-2.5 px-1 cursor-pointer hover:text-primary-text">
                <input id="adm-finance-security-deposits-refund-modal-checkbox" name="adm-finance-security-deposits-refund-modal-checkbox"
                  type="checkbox"
                  checked={checklist.duesCleared}
                  onChange={() => toggleCheck('duesCleared')}
                  className="rounded border-border text-primary-text focus-visible:ring-2 focus-visible:ring-focus-ring w-4 h-4 shrink-0"
                />
                <span>{tl('CHECK_DUES', 'All subscription fees & late penalties settled')}</span>
              </label>
            </div>
          </div>

          <div className="space-y-2" role="group" aria-labelledby="refund-disbursement-mode-label">
            <span id="refund-disbursement-mode-label" className="text-xs font-semibold text-text-secondary block">
              {tl('REFUND_MODE_LABEL', 'Refund Disbursement Mode')}
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(['upi', 'cash', 'bank'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={refundMode === mode}
                  onClick={() => onRefundModeChange(mode)}
                  className={`min-h-11 py-2 px-3 rounded-xl text-xs font-bold uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer border ${
                    refundMode === mode
                      ? 'bg-primary text-on-primary border-primary shadow-card'
                      : 'bg-card hover:bg-surface-hover text-text-secondary border-border'
                  }`}
                >
                  {mode === 'upi' ? tl('MODE_UPI', 'UPI / GPay') : mode === 'cash' ? tl('MODE_CASH', 'Cash') : tl('MODE_BANK', 'Bank Transfer')}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="refund-disbursement-ref" className="text-xs font-semibold text-text-secondary block">
              {tl('REFUND_REF_LABEL', 'Disbursement Transaction Ref / Notes')}
            </label>
            <input
              id="refund-disbursement-ref"
              maxLength={100}
              type="text"
              value={refundRef}
              onChange={(e) => onRefundRefChange(e.target.value)}
              placeholder={tl('REFUND_REF_PH', 'e.g. UPI Ref 4029192482 / Cash voucher signed')}
              className="min-h-11 w-full p-2.5 text-xs rounded-xl border border-border bg-input text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>

          {!allCleared && (
            <p role="status" className="text-xs text-warning-text">
              {tl('CHECKLIST_INCOMPLETE_HINT', 'Complete all 5 exit clearance checks to enable disbursement.')}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-11 items-center justify-center px-4 py-2 rounded-xl text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-colors"
            >
              {tl('CANCEL_BTN', 'Cancel')}
            </button>
            <button
              type="submit"
              disabled={!allCleared}
              className={`inline-flex min-h-11 items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all tabular-nums ${
                allCleared
                  ? 'bg-success text-on-success hover:opacity-90 cursor-pointer shadow-card motion-safe:active:scale-95'
                  : 'bg-surface-highlight text-text-secondary opacity-60 border border-border cursor-not-allowed'
              }`}
            >
              <CheckCircle size={14} aria-hidden="true" />
              <span>{tl('CONFIRM_DISBURSE_BTN', `Confirm & Disburse ${netFormatted}`, { amount: netFormatted })}</span>
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
export default AdminFinanceSecurityDepositsRefundModal;
