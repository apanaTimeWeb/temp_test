'use client';
// RESPONSIBILITY: Accessible empty and filtered-empty state component for accounts_expenses.
import { Receipt, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerAccountsExpensesEmptyStateProps {
  title: string;
  description?: string;
  isFiltered?: boolean;
  onResetFilters?: () => void;
}

export function ManagerAccountsExpensesEmptyState({
  title,
  description,
  isFiltered = false,
  onResetFilters,
}: ManagerAccountsExpensesEmptyStateProps) {
  const tUi = useTranslations('manager.manager_expenses.ui');

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="manager-accounts-expenses-empty-state"
      className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card px-6 py-12 text-center"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-surface-highlight text-text-secondary">
        <Receipt size={18} strokeWidth={2} aria-hidden="true" />
      </div>
      <div className="space-y-1 max-w-md">
        <p className="text-sm font-semibold text-text-primary">{title}</p>
        {description && <p className="text-xs text-text-secondary">{description}</p>}
      </div>
      {isFiltered && onResetFilters && (
        <button
          type="button"
          onClick={onResetFilters}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-surface-highlight px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        >
          <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
          <span>{tUi('reset_filters')}</span>
        </button>
      )}
    </div>
  );
}
