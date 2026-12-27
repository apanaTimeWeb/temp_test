'use client';
// RESPONSIBILITY: Localized, presentation-only column definitions for the expense ledger.
import type {
  CurrencyFormatter,
  Labels,
  ManagerAccountsExpensesExpenseSample,
  NativeCellParams,
  NativeColumn,
  PaymentMode,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/types/ManagerAccountsExpensesComponentTypes';
import { displayValue } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/utils/ManagerAccountsExpensesDisplayValue';
import { Eye, Trash2 } from 'lucide-react';

const MODE_BADGE: Record<PaymentMode, string> = {
  cash: 'bg-pay-cash-bg text-pay-cash-text border border-success',
  upi: 'bg-pay-upi-bg text-pay-upi-text border border-info',
  card: 'bg-pay-card-bg text-pay-card-text border border-border',
  bank: 'bg-pay-bank-bg text-pay-bank-text border border-warning',
};

export function createManagerExpensesExpenseColumnDefinitions(
  labels: Labels,
  formatCurrency: CurrencyFormatter,
  onViewDetails?: (expense: ManagerAccountsExpensesExpenseSample) => void,
  onRequestDelete?: (expense: ManagerAccountsExpensesExpenseSample) => void,
  canDeleteExpense?: (expense: ManagerAccountsExpensesExpenseSample) => boolean,
): NativeColumn<ManagerAccountsExpensesExpenseSample>[] {
  const isDeletable = (exp?: ManagerAccountsExpensesExpenseSample | null) => {
    if (!exp) return false;
    if (canDeleteExpense) return canDeleteExpense(exp);
    return !exp.status || exp.status.toUpperCase() === 'PENDING_APPROVAL';
  };
  const statusBadgeClass = (raw?: string) => {
    const s = (raw ?? 'PENDING_APPROVAL').toUpperCase();
    if (s === 'APPROVED' || s === 'PAID' || s === 'SETTLED') return 'bg-success-bg text-success-text border-success';
    if (s === 'REJECTED') return 'bg-danger-bg text-danger-text border-danger';
    return 'bg-warning-bg text-warning-text border-warning';
  };
  return [
    {
      field: 'date',
      headerName: labels.date,
      cellRenderer: (params: NativeCellParams<ManagerAccountsExpensesExpenseSample>) => (
        <span className="text-text-secondary text-xs font-mono whitespace-nowrap">
          {displayValue(params.value)}
        </span>
      ),
    },
    {
      field: 'category',
      headerName: labels.category,
      cellRenderer: (params: NativeCellParams<ManagerAccountsExpensesExpenseSample>) => (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-subtle text-primary-text border border-border whitespace-nowrap">
          {displayValue(params.value)}
        </span>
      ),
    },
    {
      field: 'description',
      headerName: labels.description,
      cellRenderer: (params: NativeCellParams<ManagerAccountsExpensesExpenseSample>) => (
        <div className="min-w-44">
          <span className="font-semibold text-text-primary text-xs block">{displayValue(params.value)}</span>
          {params.data?.voucherNo && (
            <span className="text-xs font-mono text-text-secondary">#{params.data.voucherNo}</span>
          )}
        </div>
      ),
    },
    {
      field: 'amount',
      headerName: labels.amount,
      align: 'right',
      cellClass: 'text-right font-semibold',
      cellRenderer: (params: NativeCellParams<ManagerAccountsExpensesExpenseSample>) => (
        <span className="text-danger-text font-bold font-mono text-xs whitespace-nowrap">
          {formatCurrency(Number(params.value ?? 0))}
        </span>
      ),
    },
    {
      field: 'mode',
      headerName: labels.mode,
      cellRenderer: (params: NativeCellParams<ManagerAccountsExpensesExpenseSample>) => {
        const mode = ((params.value as PaymentMode) || 'cash');
        const badgeClass = MODE_BADGE[mode] ?? 'bg-surface-highlight text-text-secondary border border-border';
        const isPettyCash = params.data?.source === 'petty_cash' || (!params.data?.source && mode === 'cash');
        return (
          <div className="flex flex-col gap-0.5 whitespace-nowrap">
            <span className={`inline-flex items-center w-fit px-2 py-0.5 rounded-full text-xs font-bold uppercase ${badgeClass}`}>
              {labels.modeLabels[mode] ?? mode}
            </span>
            <span className={`text-xs font-medium ${isPettyCash ? 'text-success-text' : 'text-info-text'}`}>
              {isPettyCash ? labels.pettyCashBadge : labels.bankOwnerBadge}
            </span>
          </div>
        );
      },
    },
    {
      field: 'paidBy',
      headerName: labels.paidBy,
      cellRenderer: (params: NativeCellParams<ManagerAccountsExpensesExpenseSample>) => (
        <span className="text-text-secondary text-xs">{displayValue(params.value)}</span>
      ),
    },
    {
      field: 'status',
      headerName: labels.status ?? 'Status',
      cellRenderer: (params: NativeCellParams<ManagerAccountsExpensesExpenseSample>) => {
        const s = (params.data?.status ?? 'PENDING_APPROVAL').toUpperCase();
        return (
          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${statusBadgeClass(s)}`}>
            {s.replaceAll('_', ' ')}
          </span>
        );
      },
    },
    {
      headerName: labels.actions,
      sortable: false,
      align: 'right',
      cellClass: 'text-right',
      cellRenderer: (params: NativeCellParams<ManagerAccountsExpensesExpenseSample>) => {
        const expense = params.data;
        if (!expense) return null;
        const rowIdentifier = expense.voucherNo?.trim() || expense.description?.trim() || expense.backendId || String(expense.id);

        return (
          <div className="flex justify-end items-center gap-1.5">
            {onViewDetails && (
              <button
                type="button"
                onClick={() => onViewDetails(expense)}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-info-text hover:bg-info-bg motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                title={labels.viewVoucherLabel(expense.description)}
                aria-label={labels.viewVoucherLabel(expense.description)}
              >
                <Eye size={18} strokeWidth={2} aria-hidden="true" />
              </button>
            )}

            {onRequestDelete && isDeletable(expense) ? (
              <button
                type="button"
                onClick={() => onRequestDelete(expense)}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-danger-text hover:bg-danger-bg motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                title={labels.deleteVoucherTitle}
                aria-label={labels.deleteVoucherLabel(rowIdentifier)}
              >
                <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg bg-danger-bg text-danger-text border border-danger cursor-not-allowed opacity-50"
                disabled
                title={labels.deleteUnavailable}
                aria-label={labels.deleteUnavailable}
              >
                <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
              </button>
            )}
          </div>
        );
      },
    },
  ];
}

export default createManagerExpensesExpenseColumnDefinitions;
