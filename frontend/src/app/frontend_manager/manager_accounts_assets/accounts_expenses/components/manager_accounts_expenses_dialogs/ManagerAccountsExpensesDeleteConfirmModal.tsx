'use client';
// RESPONSIBILITY: Confirmation dialog protecting destructive expense voucher deletion from single-click mistakes.
import { useManagerAccountsExpensesDialogA11y } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/hooks/useManagerAccountsExpensesDialogA11y';
import type { Expense } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/types/ManagerAccountsExpensesComponentTypes';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { AlertTriangle, Loader2, Trash2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerAccountsExpensesDeleteConfirmModalProps {
  expense: Expense | null;
  isDeleting: boolean;
  formatCurrency: (amount: number) => string;
  onCancel: () => void;
  onConfirm: (expense: Expense) => Promise<void> | void;
}

export function ManagerAccountsExpensesDeleteConfirmModal({
  expense,
  isDeleting,
  formatCurrency,
  onCancel,
  onConfirm,
}: ManagerAccountsExpensesDeleteConfirmModalProps) {
  const tUi = useTranslations('manager.manager_expenses.ui');
  const isOpen = Boolean(expense);
  useModalScrollLock(isOpen);
  const dialogRef = useManagerAccountsExpensesDialogA11y(isOpen, onCancel, isDeleting);

  if (!expense) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-delete-confirm-title"
      aria-describedby="expense-delete-confirm-desc"
      className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isDeleting) onCancel();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-md rounded-2xl border border-danger bg-overlay p-5 shadow-dialog space-y-4 focus:outline-none"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-danger-bg text-danger-text border border-danger">
              <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div>
              <h3 id="expense-delete-confirm-title" className="text-base font-bold text-text-primary">
                {tUi('delete_confirm_title')}
              </h3>
              <p className="text-xs text-text-secondary">{tUi('delete_confirm_subtitle')}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={isDeleting}
            onClick={onCancel}
            aria-label={tUi('close_dialog')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div id="expense-delete-confirm-desc" className="rounded-xl border border-border bg-card p-3.5 space-y-1.5 text-sm">
          <p className="font-semibold text-text-primary break-words">{expense.description}</p>
          <div className="flex items-center justify-between gap-2 text-xs text-text-secondary">
            <span>{expense.category}</span>
            <span className="font-mono font-bold text-danger-text">{formatCurrency(expense.amount)}</span>
          </div>
          <p className="text-xs font-mono text-text-secondary">
            {tUi('delete_confirm_date_line', { date: expense.date || '—' })}
          </p>
        </div>

        <p className="text-xs text-danger-text">{tUi('delete_confirm_warning')}</p>

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2 border-t border-border">
          <button
            type="button"
            disabled={isDeleting}
            onClick={onCancel}
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50"
          >
            {tUi('cancel')}
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={() => void onConfirm(expense)}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-danger px-4 py-2 text-xs font-semibold text-on-danger hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-60"
          >
            {isDeleting ? (
              <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
            ) : (
              <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
            )}
            <span>{isDeleting ? tUi('deleting') : tUi('confirm_delete_expense')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
