'use client';
// RESPONSIBILITY: AdminAccountsFinancialReportsCategoryBreakdown component owned by admin_accounting; responsibility folder: admin_accounts_financial_reports.

import type { AdminAccountingFinancialReportCategoryRow } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/types/AdminAccountsFinancialReportsTypes';
import { formatAdminAccountingCurrency } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/utils/AdminAccountsFinancialReportsFormatCurrency';
import { useLocale, useTranslations } from 'next-intl';

const CATEGORY_TRANSLATION_KEY: Record<string, string> = {
  Electricity: 'CATEGORY_ELECTRICITY',
  Maintenance: 'CATEGORY_MAINTENANCE',
  Internet: 'CATEGORY_INTERNET',
  Salary: 'CATEGORY_SALARY',
  Miscellaneous: 'CATEGORY_MISCELLANEOUS',
  Utilities: 'CATEGORY_UTILITIES',
  Stationery: 'CATEGORY_STATIONERY',
  Cleaning: 'CATEGORY_CLEANING',
  Rent: 'CATEGORY_RENT',
};

const CATEGORY_BAR_COLORS: Record<string, string> = {
  Electricity: 'bg-warning',
  Maintenance: 'bg-info',
  Internet: 'bg-primary',
  Salary: 'bg-danger',
  Miscellaneous: 'bg-success',
  Utilities: 'bg-info',
  Stationery: 'bg-primary',
  Cleaning: 'bg-success',
  Rent: 'bg-danger',
};

export function AdminAccountsFinancialReportsCategoryBreakdown({
  categories,
  currency = 'INR',
}: {
  categories?: readonly AdminAccountingFinancialReportCategoryRow[];
  currency?: string;
}) {
  const locale = useLocale();
  const t = useTranslations('ADMIN_ACCOUNTING.FINANCIAL_REPORTS');
  const sourceCategories = categories ?? [];
  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-border bg-card shadow-card p-6" aria-labelledby="accounting-category-breakdown-title">
      <h2 id="accounting-category-breakdown-title" className="text-xs font-semibold uppercase tracking-[0.08em] text-text-secondary mb-4">
        {t('CATEGORY_BREAKDOWN')}
      </h2>
      <div className="space-y-4">
        {sourceCategories.length === 0 ? (
          <p role="status" className="text-sm text-text-secondary py-4 text-center">
            {t('CHART_NO_DATA')}
          </p>
        ) : sourceCategories.map((category) => {
          const pct = Math.min(100, Math.max(0, Math.round(category.pct)));
          const barColor = CATEGORY_BAR_COLORS[category.category] ?? 'bg-primary';
          const labelKey = CATEGORY_TRANSLATION_KEY[category.category];
          const label = labelKey && typeof t.has === 'function' && t.has(labelKey) ? t(labelKey) : category.category;
          return (
            <div key={category.category} className="space-y-1.5">
              <div className="flex justify-between gap-4 text-xs">
                <span className="font-semibold text-text-primary">{label}</span>
                <span className="font-mono text-text-secondary">
                  {formatAdminAccountingCurrency(category.amountMinor, locale, currency)}{' '}
                  <span className="font-bold text-text-primary">({pct}%)</span>
                </span>
              </div>
              <div
                className="h-2.5 w-full overflow-hidden rounded-full bg-surface-highlight border border-border"
                role="progressbar"
                aria-label={t('CATEGORY_SHARE_ARIA', { category: label })}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={pct}
              >
                <div className={`admin-dynamic-width-${pct} h-full rounded-full ${barColor}`} />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
export default AdminAccountsFinancialReportsCategoryBreakdown;
