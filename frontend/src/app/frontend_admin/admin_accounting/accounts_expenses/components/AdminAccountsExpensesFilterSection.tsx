'use client';
// RESPONSIBILITY: AdminAccountsExpensesFilterSection component owned by admin_accounting; responsibility folder: admin_accounts_expenses_sections.

import { ADMIN_ACCOUNTING_EXPENSE_CATEGORIES } from '@/app/frontend_admin/admin_accounting/accounts_expenses/constants/admin_accounts_expenses.constants';
import type {
  AdminAccountsExpensesCategoryFilter,
  AdminAccountsExpensesFilterSectionProps,
  ExpenseCategoryOption,
} from '@/app/frontend_admin/admin_accounting/accounts_expenses/types/AdminAccountsExpensesComponentTypes';
import type { AdminExpenseTimeRange } from '@/app/frontend_admin/admin_accounting/accounts_expenses/utils/adminAccountsExpensesFilter';
import { CheckCircle2, Clock, FileSpreadsheet, RotateCcw, Search, XCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';

const CATEGORY_TRANSLATION_KEY = {
  Electricity: 'CATEGORY_ELECTRICITY',
  Utilities: 'CATEGORY_UTILITIES',
  Maintenance: 'CATEGORY_MAINTENANCE',
  Stationery: 'CATEGORY_STATIONERY',
  Internet: 'CATEGORY_INTERNET',
  Cleaning: 'CATEGORY_CLEANING',
  Miscellaneous: 'CATEGORY_MISCELLANEOUS',
  Rent: 'CATEGORY_RENT',
  Salary: 'CATEGORY_SALARY',
} as const;

/** Owns the category, date range, search and approval status filter controls. */
export function AdminAccountsExpensesFilterSection({
  value,
  categoryOptions,
  statusFilter = 'all',
  searchQuery = '',
  onSearchChange,
  onChange,
  onStatusChange,
  pendingCount = 0,
  timeRange = 'all',
  onTimeRangeChange,
  customStartDate = '',
  onCustomStartDateChange,
  customEndDate = '',
  onCustomEndDateChange,
  onExportCsv,
  onExportExcel,
}: AdminAccountsExpensesFilterSectionProps) {
  const t = useTranslations('ADMIN_ACCOUNTING.EXPENSES');

  return (
    <div className="space-y-3">
      {/* Status Filter Tabs */}
      {onStatusChange && (
        <div role="tablist" aria-label={typeof t.has === 'function' && t.has('FILTER_STATUS_ARIA') ? t('FILTER_STATUS_ARIA') : 'Filter expenses by status'} className="flex border-b border-border overflow-x-auto gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={statusFilter === 'all'}
            onClick={() => onStatusChange('all')}
            className={`min-h-11 whitespace-nowrap pb-2.5 px-3 text-xs sm:text-sm font-medium border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors ${
              statusFilter === 'all'
                ? 'border-primary text-primary-text font-semibold'
                : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            {t('TABS_ALL')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={statusFilter === 'PENDING_APPROVAL'}
            onClick={() => onStatusChange('PENDING_APPROVAL')}
            className={`min-h-11 whitespace-nowrap pb-2.5 px-3 text-xs sm:text-sm font-medium border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors ${
              statusFilter === 'PENDING_APPROVAL'
                ? 'border-primary text-primary-text font-semibold'
                : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-warning-text" aria-hidden="true" />
              <span>{t('TABS_PENDING')}</span>
              {pendingCount > 0 && (
                <span className="ms-1 rounded-full bg-warning-bg px-2 py-0.5 text-xs font-bold text-warning-text">
                  {pendingCount}
                </span>
              )}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={statusFilter === 'APPROVED'}
            onClick={() => onStatusChange('APPROVED')}
            className={`min-h-11 whitespace-nowrap pb-2.5 px-3 text-xs sm:text-sm font-medium border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors ${
              statusFilter === 'APPROVED'
                ? 'border-primary text-primary-text font-semibold'
                : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-success-text" aria-hidden="true" />
              <span>{t('TABS_APPROVED')}</span>
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={statusFilter === 'REJECTED'}
            onClick={() => onStatusChange('REJECTED')}
            className={`min-h-11 whitespace-nowrap pb-2.5 px-3 text-xs sm:text-sm font-medium border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors ${
              statusFilter === 'REJECTED'
                ? 'border-primary text-primary-text font-semibold'
                : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <XCircle className="h-3.5 w-3.5 text-danger-text" aria-hidden="true" />
              <span>{t('TABS_REJECTED')}</span>
            </span>
          </button>
        </div>
      )}

      {/* Category Dropdown, Date Range Filter, Search, Export & Reset */}
      <section
        aria-label={t('FILTER_CATEGORY')}
        className="rounded-xl border border-border bg-card p-4 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 flex-1">
            {onSearchChange && (
              <div className="relative flex-1 min-w-0 w-full sm:min-w-48 sm:max-w-xs">
                <label htmlFor="admin-expense-search" className="sr-only">
                  {t('SEARCH_LABEL')}
                </label>
                <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary pointer-events-none" aria-hidden="true" />
                <input maxLength={120}
                  id="admin-expense-search"
                  type="text"
                  placeholder={t('SEARCH_PLACEHOLDER')}
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  className="w-full rounded-md border border-border-input bg-input ps-9 pe-3 py-2 text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring min-h-11"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1" htmlFor="expense-category-filter">
                {t('FILTER_CATEGORY')}
              </label>
              <select
                id="expense-category-filter"
                className="min-h-11 rounded-md border border-border-input bg-input px-3 py-2 text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring w-40 text-sm"
                value={value}
                onChange={(event) => onChange(event.target.value as AdminAccountsExpensesCategoryFilter)}
              >
                <option value="all">{t('ALL_CATEGORIES')}</option>
                {((categoryOptions && categoryOptions.length > 0
                  ? categoryOptions
                  : ADMIN_ACCOUNTING_EXPENSE_CATEGORIES.map((name): ExpenseCategoryOption => ({ name }))) as readonly ExpenseCategoryOption[]
                ).map((cat) => {
                  const key = CATEGORY_TRANSLATION_KEY[cat.name as keyof typeof CATEGORY_TRANSLATION_KEY];
                  return (
                    <option key={cat.id ?? cat.name} value={cat.name}>
                      {key && typeof t.has === 'function' && t.has(key) ? t(key) : cat.name}
                    </option>
                  );
                })}
              </select>
            </div>

            {onTimeRangeChange && (
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1" htmlFor="expense-timerange-filter">
                  {t('DATE_RANGE_LABEL')}
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    id="expense-timerange-filter"
                    aria-label={t('DATE_RANGE_ARIA')}
                    className="min-h-11 rounded-md border border-border-input bg-input px-3 py-2 text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring w-36 text-sm"
                    value={timeRange}
                    onChange={(e) => onTimeRangeChange(e.target.value as AdminExpenseTimeRange)}
                  >
                    <option value="all">{t('DATE_ALL')}</option>
                    <option value="today">{t('DATE_TODAY')}</option>
                    <option value="this_week">{t('DATE_THIS_WEEK')}</option>
                    <option value="this_month">{t('DATE_THIS_MONTH')}</option>
                    <option value="last_month">{t('DATE_LAST_MONTH')}</option>
                    <option value="custom">{t('DATE_CUSTOM')}</option>
                  </select>
                  {timeRange === 'custom' && (
                    <div className="flex items-center gap-1">
                      <input id="adm-accounts-expenses-filter-section-custom-start-date" name="adm-accounts-expenses-filter-section-custom-start-date"
                        type="date"
                        aria-label={t('START_DATE_FILTER_ARIA')}
                        value={customStartDate}
                        onChange={(e) => onCustomStartDateChange?.(e.target.value)}
                        className="min-h-11 rounded-md border border-border-input bg-input px-2.5 py-1 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                      />
                      <span className="text-xs text-text-secondary">{t('RANGE_TO')}</span>
                      <input id="adm-accounts-expenses-filter-section-custom-end-date" name="adm-accounts-expenses-filter-section-custom-end-date"
                        type="date"
                        aria-label={t('END_DATE_FILTER_ARIA')}
                        value={customEndDate}
                        onChange={(e) => onCustomEndDateChange?.(e.target.value)}
                        className="min-h-11 rounded-md border border-border-input bg-input px-2.5 py-1 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onExportCsv && (
              <button
                type="button"
                onClick={onExportCsv}
                className="inline-flex items-center rounded-md border border-border bg-card px-3 py-2 text-xs font-semibold text-text-secondary min-h-11 cursor-pointer gap-1.5 hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
                title={t('EXPORT_CSV_TITLE')}
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-success-text" aria-hidden="true" />
                <span>{t('EXPORT_CSV')}</span>
              </button>
            )}
            {onExportExcel && (
              <button
                type="button"
                onClick={onExportExcel}
                className="inline-flex items-center rounded-md border border-border bg-card px-3 py-2 text-xs font-semibold text-text-secondary min-h-11 cursor-pointer gap-1.5 hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
                title={t('EXPORT_EXCEL_TITLE')}
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-success-text" aria-hidden="true" />
                <span>{t('EXPORT_EXCEL')}</span>
              </button>
            )}
            <button
              type="button"
              className="inline-flex items-center rounded-md border border-border px-3 py-2 text-sm font-medium bg-card text-text-secondary min-h-11 cursor-pointer gap-1 hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              onClick={() => {
                onChange('all');
                if (onSearchChange) onSearchChange('');
                if (onStatusChange) onStatusChange('all');
                if (onTimeRangeChange) onTimeRangeChange('all');
                if (onCustomStartDateChange) onCustomStartDateChange('');
                if (onCustomEndDateChange) onCustomEndDateChange('');
              }}
            >
              <RotateCcw size={14} className="text-danger-text" aria-hidden="true" /> {t('RESET')}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

export default AdminAccountsExpensesFilterSection;
export type { AdminAccountsExpensesCategoryFilter,AdminAccountsExpensesFilterSectionProps };
