'use client';
// RESPONSIBILITY: AdminAccountsExpensesKpiSection component owned by admin_accounting; responsibility folder: admin_accounts_expenses_sections.

import type { AdminAccountsExpensesKpiSectionProps } from '@/app/frontend_admin/admin_accounting/accounts_expenses/types/AdminAccountsExpensesComponentTypes';
import { formatGroupedExpenseTotals } from '@/app/frontend_admin/admin_accounting/accounts_expenses/utils/AdminAccountsExpensesFormatCurrency';
import { Clock, Filter, Tag, TrendingDown } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

export function AdminAccountsExpensesKpiSection({
  expenses,
  visibleExpenses,
  timeRangeLabel,
  isFiltered = false,
}: AdminAccountsExpensesKpiSectionProps) {
  const locale = useLocale();
  const t = useTranslations('ADMIN_ACCOUNTING.EXPENSES');

  const approvedExpenses = expenses.filter((e) => (e.status ?? 'APPROVED') === 'APPROVED');
  const pendingExpenses = expenses.filter((e) => e.status === 'PENDING_APPROVAL');
  const activeCurrency = expenses[0]?.currency ?? visibleExpenses[0]?.currency ?? 'INR';

  const onlyRejectedVisible = visibleExpenses.length > 0 && visibleExpenses.every((e) => e.status === 'REJECTED');
  const filteredRowsForTotal = onlyRejectedVisible
    ? visibleExpenses
    : visibleExpenses.filter((e) => e.status !== 'REJECTED');
  const categoriesCount = new Set(expenses.map((e) => e.category)).size;

  const allTimeLabel = t('RANGE_ALL_TIME');
  const rangeBadge = timeRangeLabel && timeRangeLabel !== allTimeLabel && timeRangeLabel !== 'All Time'
    ? timeRangeLabel
    : null;
  const filteredBadge = isFiltered
    ? (typeof t.has === 'function' && t.has('FILTERED_SCOPE_BADGE') ? t('FILTERED_SCOPE_BADGE') : 'Filtered')
    : rangeBadge;

  const kpis = [
    {
      label: t('TOTAL_EXPENSES'),
      value: formatGroupedExpenseTotals(approvedExpenses, locale, activeCurrency),
      icon: TrendingDown,
      surfaceCls: 'admin-kpi-surface--danger',
      iconBox: 'bg-danger-bg border-danger text-danger-text',
      badgeBg: 'bg-danger-bg border-danger text-danger-text',
      sub: `${approvedExpenses.length} ${t('STATUS_APPROVED')}`,
      badge: rangeBadge,
    },
    {
      label: t('KPI_PENDING_APPROVAL'),
      value: formatGroupedExpenseTotals(pendingExpenses, locale, activeCurrency),
      icon: Clock,
      surfaceCls: 'admin-kpi-surface--warning',
      iconBox: 'bg-warning-bg border-warning text-warning-text',
      badgeBg: 'bg-warning-bg border-warning text-warning-text',
      sub: `${pendingExpenses.length} ${t('STATUS_PENDING')}`,
      badge: null,
    },
    {
      label: t('FILTERED_TOTAL'),
      value: formatGroupedExpenseTotals(filteredRowsForTotal, locale, activeCurrency),
      icon: Filter,
      surfaceCls: 'admin-kpi-surface--info',
      iconBox: 'bg-info-bg border-info text-info-text',
      badgeBg: 'bg-info-bg border-info text-info-text',
      sub: timeRangeLabel
        ? `${filteredRowsForTotal.length} ${t('ENTRIES')} · ${timeRangeLabel}`
        : `${filteredRowsForTotal.length} ${t('ENTRIES')}`,
      badge: filteredBadge,
    },
    {
      label: t('CATEGORIES'),
      value: String(categoriesCount),
      icon: Tag,
      surfaceCls: 'admin-kpi-surface--primary',
      iconBox: 'bg-purple-bg border-purple-text text-purple-text',
      badgeBg: 'bg-purple-bg border-purple-text text-purple-text',
      sub: t('ALL_CATEGORIES'),
      badge: null,
    },
  ];

  return (
    <section aria-label={t('SUMMARY_ARIA')} className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {kpis.map(({ label, value, icon: Icon, surfaceCls, iconBox, badgeBg, sub, badge }) => (
        <div
          key={label}
          className={`group relative overflow-hidden rounded-2xl border p-5 shadow-card motion-safe:transition-transform motion-safe:duration-300 motion-safe:hover:scale-[1.01] ${surfaceCls}`}
        >
          <div className="relative z-10 flex items-start justify-between gap-2">
            <div className="flex flex-col gap-1.5 min-w-0">
              <span className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-text-secondary truncate">
                {label}
              </span>
              {badge && (
                <span className={`self-start rounded-full border px-2 py-0.5 text-xs font-bold shadow-card ${badgeBg}`}>
                  {badge}
                </span>
              )}
            </div>
            <div className={`p-2.5 rounded-xl border shrink-0 motion-safe:transition-transform motion-safe:group-hover:scale-110 shadow-card ${iconBox}`}>
              <Icon size={18} strokeWidth={2.2} aria-hidden="true" />
            </div>
          </div>

          <div className="relative z-10 mt-3 sm:mt-4">
            <p className="text-xl sm:text-2xl font-extrabold tracking-tight text-text-primary tabular-nums break-words">{value}</p>
            <p className="mt-3.5 pt-2.5 border-t border-border text-xs font-medium text-text-secondary truncate">{sub}</p>
          </div>
        </div>
      ))}
    </section>
  );
}

export default AdminAccountsExpensesKpiSection;
export type { AdminAccountsExpensesKpiSectionProps };
