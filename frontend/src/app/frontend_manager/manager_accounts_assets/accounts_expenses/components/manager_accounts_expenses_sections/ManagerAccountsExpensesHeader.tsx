'use client';
// RESPONSIBILITY: Page header bar with record count badge, print, sync, and add-expense triggers.
import { Loader2, Plus, Printer, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerAccountsExpensesHeaderProps {
  recordsCount: number;
  isSyncing: boolean;
  onPrint: () => void;
  onSync: () => void;
  onOpenAdd: () => void;
}

export function ManagerAccountsExpensesHeader({
  recordsCount,
  isSyncing,
  onPrint,
  onSync,
  onOpenAdd,
}: ManagerAccountsExpensesHeaderProps) {
  const tUi = useTranslations('manager.manager_expenses.ui');

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
            {tUi('expense_ledger')}
          </h1>
          <span className="text-xs px-2.5 py-0.5 rounded-full bg-primary-subtle text-primary-text font-bold border border-border">
            {tUi('records_count_badge', { count: recordsCount })}
          </span>
        </div>
        <p className="text-xs sm:text-sm text-text-secondary mt-1">
          {tUi('expense_ledger_subtitle')}
        </p>
      </div>

      <div className="flex items-center flex-wrap gap-2.5">
        <button
          type="button"
          onClick={onPrint}
          className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        >
          <Printer size={18} strokeWidth={2} aria-hidden="true" />
          <span>{tUi('print_report')}</span>
        </button>

        <button
          type="button"
          onClick={onSync}
          disabled={isSyncing}
          className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover shadow-card cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        >
          {isSyncing ? (
            <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
          ) : (
            <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
          )}
          <span>{isSyncing ? tUi('syncing_balances') : tUi('sync_balances')}</span>
        </button>

        <button
          type="button"
          onClick={onOpenAdd}
          className="inline-flex min-h-11 items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover shadow-card cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        >
          <Plus size={18} strokeWidth={2} aria-hidden="true" />
          <span>{tUi('add_expense')}</span>
        </button>
      </div>
    </div>
  );
}
