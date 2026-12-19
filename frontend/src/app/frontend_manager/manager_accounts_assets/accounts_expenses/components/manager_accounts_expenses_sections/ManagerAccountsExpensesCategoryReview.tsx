'use client';
// RESPONSIBILITY: Displays available expense categories in a dismissible panel.
import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerAccountsExpensesCategoryReviewProps {
  isOpen: boolean;
  categories: readonly string[];
  onClose: () => void;
}

export function ManagerAccountsExpensesCategoryReview({
  isOpen,
  categories,
  onClose,
}: ManagerAccountsExpensesCategoryReviewProps) {
  const tUi = useTranslations('manager.manager_expenses.ui');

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
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {categories.map((category) => (
          <div
            key={category}
            className="px-3 py-2.5 rounded-xl border border-border bg-surface-highlight text-xs font-semibold text-text-primary flex items-center gap-2"
          >
            <div className="w-2 h-2 rounded-full bg-primary shrink-0" aria-hidden="true" />
            <span>{tUi(`category_${category.toLowerCase()}`)}</span>
          </div>
        ))}
      </div>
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
