'use client';
// RESPONSIBILITY: Displays available expense categories in a dismissible panel.
import { MANAGER_ACCOUNTING_EXPENSE_CATEGORIES } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/constants/ManagerAccountsExpensesConstants';
import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerAccountsExpensesCategoryReviewProps {
  isOpen: boolean;
  categories: readonly string[];
  categoryBudgets?: Record<string, { budgetMinor: number; currency: string }>;
  onClose: () => void;
}

function formatCategoryBudget(entry?: { budgetMinor: number; currency: string }): string | null {
  if (!entry || !Number.isFinite(entry.budgetMinor) || entry.budgetMinor <= 0) return null;
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: entry.currency || 'INR',
      maximumFractionDigits: entry.budgetMinor % 100 === 0 ? 0 : 2,
    }).format(entry.budgetMinor / 100);
  } catch {
    return null;
  }
}

export function ManagerAccountsExpensesCategoryReview({
  isOpen,
  categories,
  categoryBudgets,
  onClose,
}: ManagerAccountsExpensesCategoryReviewProps) {
  const tUi = useTranslations('manager.manager_expenses.ui');
  const formatCategory = (category: string) => {
    const isKnown = (MANAGER_ACCOUNTING_EXPENSE_CATEGORIES as readonly string[]).some(
      (k) => k.toLowerCase() === category.toLowerCase(),
    );
    return isKnown ? tUi(`category_${category.toLowerCase()}`) : category;
  };

  if (!isOpen) return null;

  return (
    <section
      aria-labelledby="manager-expenses-category-review-title"
      className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card"
      role="region"
    >
      <div className="flex items-center justify-between pb-3 border-b border-border gap-3">
        <h2 className="text-base font-bold text-text-primary" id="manager-expenses-category-review-title">
          {tUi('expense_categories')}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={tUi('close_dialog')}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        >
          <X size={18} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
      <p className="mt-2 text-xs text-text-secondary">
        {tUi('review_sample_budget_allocation_per_expense_category')}
      </p>
      {categories.length === 0 ? (
        <div
          role="status"
          className="mt-4 rounded-xl border border-dashed border-border bg-surface-highlight px-4 py-6 text-center text-xs text-text-secondary"
        >
          {tUi('no_expense_categories_configured')}
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {categories.map((category) => {
            const budgetLabel = formatCategoryBudget(categoryBudgets?.[category.trim().toLowerCase()]);
            return (
              <div
                key={category}
                className="px-3 py-2.5 rounded-xl border border-border bg-surface-highlight text-xs font-semibold text-text-primary flex items-center justify-between gap-2"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-primary shrink-0" aria-hidden="true" />
                  <span className="truncate">{formatCategory(category)}</span>
                </span>
                {budgetLabel && (
                  <span className="text-caption font-mono text-text-secondary shrink-0">{budgetLabel}</span>
                )}
              </div>
            );
          })}
        </div>
      )}
      <div className="mt-5 flex justify-end">
        <button
          className="inline-flex min-h-11 items-center justify-center px-4 py-2 rounded-xl border border-border bg-card hover:bg-surface-hover text-xs font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          onClick={onClose}
          type="button"
        >
          {tUi('close')}
        </button>
      </div>
    </section>
  );
}
