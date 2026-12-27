'use client';
// RESPONSIBILITY: Renders the accounts_expenses ledger card with desktop table, mobile cards, and empty state.
import { ManagerAccountsExpensesEmptyState } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/manager_accounts_expenses_sections/ManagerAccountsExpensesEmptyState';
import ManagerAccountsExpensesNativeTable from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/manager_accounts_expenses_table_parts/ManagerAccountsExpensesNativeTable';
import type {
  Expense,
  ManagerAccountsExpensesExpenseLedgerProps,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/types/ManagerAccountsExpensesComponentTypes';
import { displayValue } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/utils/ManagerAccountsExpensesDisplayValue';
import { Eye, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function ManagerAccountsExpensesExpenseLedger({
  rows,
  columnDefs,
  emptyMessage,
  emptyDescription,
  isFiltered = false,
  onResetFilters,
  onViewDetails,
  onRequestDelete,
  canDeleteExpense,
  formatCurrency,
}: ManagerAccountsExpensesExpenseLedgerProps) {
  const tUi = useTranslations('manager.manager_expenses.ui');

  if (rows.length === 0) {
    return (
      <ManagerAccountsExpensesEmptyState
        title={emptyMessage}
        description={emptyDescription}
        isFiltered={isFiltered}
        onResetFilters={onResetFilters}
      />
    );
  }

  const renderMobileCard = (row: Expense) => {
    const isPetty = row.source === 'petty_cash' || (!row.source && row.mode === 'cash');
    const rowId = row.voucherNo?.trim() || row.description?.trim() || row.backendId || String(row.id);
    const status = (row.status ?? 'PENDING_APPROVAL').toUpperCase();
    const canDelete = canDeleteExpense ? canDeleteExpense(row) : !row.status || status === 'PENDING_APPROVAL';
    const badgeCls =
      status === 'APPROVED' || status === 'PAID' || status === 'SETTLED'
        ? 'border-success bg-success-bg text-success-text'
        : status === 'REJECTED'
          ? 'border-danger bg-danger-bg text-danger-text'
          : 'border-warning bg-warning-bg text-warning-text';
    return (
      <article className="rounded-xl border border-border bg-surface-highlight p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="text-sm font-semibold text-text-primary break-words">{displayValue(row.description)}</p>
            <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary">
              <span className="font-mono">{displayValue(row.date)}</span>
              <span className="rounded-full border border-border bg-primary-subtle px-2 py-0.5 font-semibold text-primary-text">
                {displayValue(row.category)}
              </span>
              <span className={`rounded-full border px-2 py-0.5 font-semibold ${badgeCls}`}>
                {status.replaceAll('_', ' ')}
              </span>
            </div>
          </div>
          <span className="text-sm font-bold font-mono text-danger-text shrink-0">
            {formatCurrency ? formatCurrency(row.amount) : displayValue(row.amount)}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs border-t border-border pt-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold uppercase text-text-primary">{tUi(row.mode)}</span>
            <span className={isPetty ? 'text-success-text font-medium' : 'text-info-text font-medium'}>
              {isPetty ? tUi('petty_cash_badge') : tUi('bank_owner_badge')}
            </span>
          </div>
          <span className="text-text-secondary">{displayValue(row.paidBy)}</span>
        </div>
        {(row.vendorName || row.notes) && (
          <p className="text-xs text-text-secondary break-words">
            {row.vendorName ? `${tUi('vendor')}: ${row.vendorName}` : ''}
            {row.vendorName && row.notes ? ' · ' : ''}
            {row.notes ?? ''}
          </p>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          {onViewDetails && (
            <button
              type="button"
              onClick={() => onViewDetails(row)}
              aria-label={tUi('view_voucher_aria', { description: row.description })}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-info-text hover:bg-info-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              <Eye size={18} strokeWidth={2} aria-hidden="true" />
              <span>{tUi('view_action')}</span>
            </button>
          )}
          {onRequestDelete && canDelete && (
            <button
              type="button"
              onClick={() => onRequestDelete(row)}
              aria-label={tUi('delete_voucher_aria', { id: rowId })}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-danger bg-danger-bg px-3 text-xs font-semibold text-danger-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
              <span>{tUi('delete_action')}</span>
            </button>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-3 sm:p-4 shadow-card">
      <ManagerAccountsExpensesNativeTable
        getRowKey={(row) => row.backendId ?? String(row.id)}
        rows={[...rows]}
        columns={columnDefs}
        renderMobileCard={renderMobileCard}
        labels={{
          previous: tUi('previous_page'),
          next: tUi('next_page'),
          rowsPerPage: tUi('rows_per_page'),
          pageOf: (page, total) => tUi('page_of_summary', { page, total }),
          showingRange: (start, end, total) => tUi('showing_range_summary', { start, end, total }),
          sortByLabel: (header, direction) => tUi('sort_by_aria', { header, direction }),
          sortAsc: tUi('sort_ascending'),
          sortDesc: tUi('sort_descending'),
          sortNone: tUi('sort_unsorted'),
        }}
      />
    </div>
  );
}
