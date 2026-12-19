'use client';
// RESPONSIBILITY: Category filter pills and full category dropdown for accounts_expenses.
import '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/manager_accounts_expenses_styles/ManagerAccountsExpensesStyles.css';
import type { ManagerAccountsExpensesExpenseCategoryFilterProps } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/types/ManagerAccountsExpensesComponentTypes';
import { Tag, TrendingUp } from 'lucide-react';
import { useTranslations } from 'next-intl';

const CATEGORY_ACTIVE_CLASSES: Record<string, string> = {
  all: 'mex-pill-indigo-active',
  Utilities: 'mex-mode-bank-active',
  Maintenance: 'mex-mode-cash-active',
  Internet: 'mex-mode-upi-active',
  Salary: 'mex-mode-card-active',
  Electricity: 'mex-pill-yellow-active',
};

export default function ManagerAccountsExpensesExpenseCategoryFilter({
  categories,
  value,
  onChange,
  onViewCategories,
  labels,
}: ManagerAccountsExpensesExpenseCategoryFilterProps) {
  const tUi = useTranslations('manager.manager_expenses.ui');
  const topCategories = ['all', ...categories.slice(0, 5)];
  const categoryLabel = (cat: string) =>
    cat === 'all' ? labels.allCategories : tUi(`category_${cat.toLowerCase()}`);

  return (
    <div className="flex flex-col gap-3 p-3.5 sm:p-4 bg-card border border-border rounded-2xl shadow-card">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          <span className="text-xs font-semibold text-text-secondary flex items-center gap-1.5 shrink-0 mr-1">
            <Tag size={18} strokeWidth={2} className="text-text-primary shrink-0" aria-hidden="true" />
            <span>{labels.filterByCategory}:</span>
          </span>

          {topCategories.map((cat) => {
            const isActive = value === cat;
            const activeClass = CATEGORY_ACTIVE_CLASSES[cat] || 'mex-pill-blue-active';
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={isActive}
                onClick={() => onChange(cat)}
                className={`inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                  isActive
                    ? `${activeClass} border font-bold`
                    : 'bg-surface-highlight text-text-secondary hover:text-text-primary hover:bg-surface-hover border border-border'
                }`}
              >
                <span>{categoryLabel(cat)}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onViewCategories}
          className="self-start sm:self-auto inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        >
          <TrendingUp size={18} strokeWidth={2} aria-hidden="true" />
          <span>{labels.viewCategories}</span>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-2 border-t border-border">
        <label htmlFor="expense-category-dropdown-select" className="text-xs text-text-secondary whitespace-nowrap">
          {labels.moreCategories}
        </label>
        <select
          id="expense-category-dropdown-select"
          className="min-h-11 px-3 py-2 bg-input border border-border rounded-lg text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus cursor-pointer w-full sm:w-auto"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="all">{labels.allCategories}</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {categoryLabel(c)}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
