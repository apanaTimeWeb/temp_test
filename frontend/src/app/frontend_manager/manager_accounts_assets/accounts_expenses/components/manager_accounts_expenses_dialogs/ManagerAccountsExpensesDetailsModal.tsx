'use client';
// RESPONSIBILITY: Accessible expense voucher detail modal with print and safe delete-confirm dispatch.
import { useManagerAccountsExpensesDialogA11y } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/hooks/useManagerAccountsExpensesDialogA11y';
import type { Expense } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/types/ManagerAccountsExpensesComponentTypes';
import { displayValue } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/utils/ManagerAccountsExpensesDisplayValue';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { Calendar, FileText, Printer, Receipt, ShieldCheck, Tag, Trash2, User, Wallet, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

export interface ManagerAccountsExpensesDetailsModalProps {
  isOpen: boolean;
  expense: Expense | null;
  formatCurrency: (val: number) => string;
  onClose: () => void;
  onRequestDelete?: (expense: Expense) => void;
  canDeleteExpense?: (expense: Expense) => boolean;
}

export function ManagerAccountsExpensesDetailsModal({
  isOpen,
  expense,
  formatCurrency,
  onClose,
  onRequestDelete,
  canDeleteExpense,
}: ManagerAccountsExpensesDetailsModalProps) {
  const tUi = useTranslations('manager.manager_expenses.ui');
  useModalScrollLock(isOpen && Boolean(expense));
  const dialogRef = useManagerAccountsExpensesDialogA11y(isOpen && Boolean(expense), onClose);

  if (!isOpen || !expense) return null;

  const isPetty = expense.source === 'petty_cash' || (!expense.source && expense.mode === 'cash');
  const displayVoucherId = expense.voucherNo || expense.backendId || String(expense.id);
  const canDelete = canDeleteExpense
    ? canDeleteExpense(expense)
    : !expense.status || expense.status.toUpperCase() === 'PENDING_APPROVAL';
  const safeReceiptUrl =
    expense.receiptUrl && /^(https?:\/\/|\/(?!\/))/i.test(expense.receiptUrl) ? expense.receiptUrl : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-details-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-page/80"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative w-full max-w-lg rounded-2xl border border-border bg-overlay p-5 sm:p-6 shadow-dialog space-y-4 max-h-[90vh] overflow-y-auto focus:outline-none"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-danger-bg text-danger-text border border-danger flex items-center justify-center shrink-0">
              <Receipt size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-surface-highlight border border-border text-text-secondary break-all">
                  {tUi('voucher_badge', { id: displayVoucherId })}
                </span>
                <span className="text-xs px-2 py-0.5 rounded-full font-bold uppercase bg-primary-subtle text-primary-text border border-border">
                  {displayValue(expense.category)}
                </span>
                {expense.status && (
                  <span className="text-xs px-2 py-0.5 rounded-full font-semibold bg-surface-highlight text-text-secondary border border-border">
                    {expense.status}
                  </span>
                )}
              </div>
              <h2 id="expense-details-title" className="text-base font-bold text-text-primary mt-1 break-words">
                {expense.description}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            aria-label={tUi('close_dialog')}
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 rounded-xl bg-danger-bg border border-danger flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs text-danger-text font-semibold uppercase tracking-wider block">
              {tUi('disbursed_amount')}
            </span>
            <span className="text-xs font-medium text-text-secondary">
              {tUi('fund_source_label')}{' '}
              <strong className={isPetty ? 'text-success-text' : 'text-info-text'}>
                {isPetty ? tUi('petty_cash_float') : tUi('bank_owner_account')}
              </strong>
            </span>
          </div>
          <span className="text-2xl font-black font-mono text-danger-text">
            {formatCurrency(expense.amount)}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
            <span className="text-xs text-text-secondary flex items-center gap-1.5 font-medium">
              <Calendar size={18} strokeWidth={2} className="text-text-primary shrink-0" aria-hidden="true" />
              {tUi('disbursement_date')}
            </span>
            <p className="font-semibold text-text-primary font-mono">{displayValue(expense.date)}</p>
          </div>

          <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
            <span className="text-xs text-text-secondary flex items-center gap-1.5 font-medium">
              <Wallet size={18} strokeWidth={2} className="text-success-text shrink-0" aria-hidden="true" />
              {tUi('payment_mode')}
            </span>
            <p className="font-semibold text-success-text uppercase tracking-wide">
              {tUi(expense.mode)}
            </p>
          </div>

          <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
            <span className="text-xs text-text-secondary flex items-center gap-1.5 font-medium">
              <User size={18} strokeWidth={2} className="text-text-primary shrink-0" aria-hidden="true" />
              {tUi('paid_by_disbursed_by')}
            </span>
            <p className="font-semibold text-text-primary break-words">{displayValue(expense.paidBy)}</p>
          </div>

          <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
            <span className="text-xs text-text-secondary flex items-center gap-1.5 font-medium">
              <Tag size={18} strokeWidth={2} className="text-warning-text shrink-0" aria-hidden="true" />
              {tUi('accounting_head')}
            </span>
            <p className="font-semibold text-warning-text">{displayValue(expense.category)}</p>
          </div>

          {expense.vendorName && (
            <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1 sm:col-span-2">
              <span className="text-xs text-text-secondary flex items-center gap-1.5 font-medium">
                <User size={18} strokeWidth={2} className="text-text-primary shrink-0" aria-hidden="true" />
                {tUi('vendor')}
              </span>
              <p className="font-medium text-text-primary break-words">{expense.vendorName}</p>
            </div>
          )}

          {safeReceiptUrl && (
            <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1 sm:col-span-2">
              <span className="text-xs text-text-secondary flex items-center gap-1.5 font-medium">
                <FileText size={18} strokeWidth={2} className="text-text-primary shrink-0" aria-hidden="true" />
                {tUi('receipt')}
              </span>
              <a href={safeReceiptUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-primary-text underline break-all">
                {safeReceiptUrl}
              </a>
            </div>
          )}

          {expense.notes && (
            <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1 sm:col-span-2">
              <span className="text-xs text-text-secondary flex items-center gap-1.5 font-medium">
                <FileText size={18} strokeWidth={2} className="text-text-primary shrink-0" aria-hidden="true" />
                {tUi('notes')}
              </span>
              <p className="font-medium text-text-primary break-words">{expense.notes}</p>
            </div>
          )}
        </div>

        <div className="p-3 rounded-xl bg-surface-highlight border border-border text-xs text-text-secondary leading-relaxed flex items-start gap-2">
          <ShieldCheck size={18} strokeWidth={2} className="text-text-primary shrink-0 mt-0.5" aria-hidden="true" />
          <span>{tUi('voucher_audit_notice')}</span>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-3 border-t border-border">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            <Printer size={18} strokeWidth={2} aria-hidden="true" />
            <span>{tUi('print_expense_voucher')}</span>
          </button>

          <div className="flex items-center gap-2 justify-end">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-11 items-center justify-center px-4 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              {tUi('close')}
            </button>
            {onRequestDelete && canDelete && (
              <button
                type="button"
                onClick={() => onRequestDelete(expense)}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-danger-bg text-danger-text border border-danger hover:opacity-90 text-xs font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
                <span>{tUi('delete_record')}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ManagerAccountsExpensesDetailsModal;
