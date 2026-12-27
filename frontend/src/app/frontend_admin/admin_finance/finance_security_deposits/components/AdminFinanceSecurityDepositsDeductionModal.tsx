'use client';

import type { AdminFinanceSecurityDeposit } from '@/app/frontend_admin/admin_finance/finance_security_deposits/types/AdminFinanceSecurityDepositsTypes';
import { formatAdminFinanceSecurityDepositsCurrency } from '@/app/frontend_admin/admin_finance/finance_security_deposits/utils/formatAdminFinanceSecurityDepositsCurrency';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { CheckCircle, Minus, Wallet, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

export interface AdminFinanceSecurityDepositsDeductionModalProps {
  deductionTarget: AdminFinanceSecurityDeposit | null;
  onClose: () => void;
  deductionReason: string;
  onDeductionReasonChange: (reason: string) => void;
  deductionAmount: string;
  onDeductionAmountChange: (amount: string) => void;
  onConfirmDeduction: (e: React.FormEvent) => void;
}

export function AdminFinanceSecurityDepositsDeductionModal({
  deductionTarget,
  onClose,
  deductionReason,
  onDeductionReasonChange,
  deductionAmount,
  onDeductionAmountChange,
  onConfirmDeduction,
}: AdminFinanceSecurityDepositsDeductionModalProps) {
  const t = useTranslations('ADMIN_FINANCE_SECURITY_DEPOSITS');
  const tl = (k: string, f: string, v?: Record<string, string | number>) => (typeof t.has === 'function' && t.has(k) ? t(k, v) : f);
  if (!deductionTarget) return null;

  const currency = deductionTarget.currency ?? 'INR';
  const currentAvailable = deductionTarget.depositAmount - (deductionTarget.deductionAmount || 0);
  const configuredLostKeyFee =
    deductionTarget.lostKeyFeeMinor != null && deductionTarget.lostKeyFeeMinor > 0
      ? deductionTarget.lostKeyFeeMinor
      : null;
  const appliedFormatted = formatAdminFinanceSecurityDepositsCurrency(Number(deductionAmount) || 0, 0, currency);

  return (
    <Dialog open={Boolean(deductionTarget)} onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
      <DialogContent className="w-full max-w-md rounded-2xl border border-border bg-overlay p-6 shadow-dialog space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-danger-bg text-danger-text border border-danger">
              <Minus size={18} aria-hidden="true" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-text-primary">
                {tl('DEDUCT_MODAL_TITLE', 'Log Penalty / Damage Deduction')}
              </DialogTitle>
              <p className="text-xs text-text-secondary">{tl('DEDUCT_MODAL_SUBTITLE', "Apply deduction from student's active deposit.")}</p>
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

        <form onSubmit={onConfirmDeduction} className="space-y-4">
          <div className="p-3.5 bg-surface-highlight rounded-xl border border-border text-xs space-y-1">
            <p className="text-text-secondary">{tl('STUDENT_NAME_LABEL', 'Student Name')}</p>
            <p className="font-bold text-text-primary text-sm">
              {deductionTarget.studentName} ({deductionTarget.smartId})
            </p>
            <div className="flex justify-between pt-1 border-t border-border mt-1">
              <span className="text-text-secondary">{tl('AVAILABLE_ESCROW', 'Available Escrow Deposit:')}</span>
              <span className="font-bold text-success-text tabular-nums">
                {formatAdminFinanceSecurityDepositsCurrency(currentAvailable, 0, currency)}
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="deduction-reason-select" className="text-xs font-semibold text-text-secondary block">
              {tl('DEDUCTION_REASON_LABEL', 'Deduction Reason')} *
            </label>
            <select
              id="deduction-reason-select"
              value={deductionReason}
              onChange={(e) => {
                const r = e.target.value;
                onDeductionReasonChange(r);
                if (r === 'Locker Key Lost') {
                  onDeductionAmountChange(configuredLostKeyFee != null ? String(configuredLostKeyFee) : '');
                } else if (configuredLostKeyFee != null && deductionAmount === String(configuredLostKeyFee)) {
                  onDeductionAmountChange('');
                }
              }}
              className="min-h-11 w-full p-2.5 rounded-xl border border-border bg-input text-text-primary text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              <option value="Locker Key Lost">
                {configuredLostKeyFee != null
                  ? `${tl('REASON_LOCKER_KEY', 'Locker Key Lost')} (${formatAdminFinanceSecurityDepositsCurrency(configuredLostKeyFee, 0, currency)})`
                  : tl('REASON_LOCKER_KEY', 'Locker Key Lost')}
              </option>
              <option value="Desk or Chair Damage">{tl('REASON_DESK_DAMAGE', 'Desk or Chair Damage')}</option>
              <option value="Lost Library RFID Smart ID">{tl('REASON_LOST_ID', 'Lost Library RFID Smart ID')}</option>
              <option value="Unpaid Late Overstay Fee">{tl('REASON_OVERSTAY', 'Unpaid Late Overstay Fee')}</option>
              <option value="Other">{tl('REASON_OTHER', 'Other Specific Deduction')}</option>
            </select>
            {deductionReason === 'Locker Key Lost' && configuredLostKeyFee == null ? (
              <p className="text-xs text-text-secondary">
                {tl('NO_POLICY_FEE_HINT', 'No branch locker policy fee configured; enter deduction amount manually.')}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="deduction-amount-input" className="text-xs font-semibold text-text-secondary block">
              {tl('DEDUCTION_AMOUNT_LABEL', 'Deduction Amount')} ({currency}) *
            </label>
            <div className="relative">
              <Wallet
                size={14}
                className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="deduction-amount-input"
                type="number"
                min="0.01"
                step="0.01"
                max={currentAvailable}
                required
                placeholder={tl('DEDUCTION_AMOUNT_PLACEHOLDER', 'Enter amount')}
                value={deductionAmount}
                onChange={(e) => onDeductionAmountChange(e.target.value)}
                className="min-h-11 w-full ps-9 pe-4 py-2.5 text-xs font-bold rounded-xl border border-border bg-input text-text-primary tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </div>
          </div>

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
              className="inline-flex min-h-11 items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-danger text-on-danger hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring shadow-card cursor-pointer motion-safe:transition-transform motion-safe:active:scale-95 tabular-nums"
            >
              <CheckCircle size={14} aria-hidden="true" />
              <span>{tl('APPLY_DEDUCTION_BTN', `Apply ${appliedFormatted} Deduction`, { amount: appliedFormatted })}</span>
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
export default AdminFinanceSecurityDepositsDeductionModal;
