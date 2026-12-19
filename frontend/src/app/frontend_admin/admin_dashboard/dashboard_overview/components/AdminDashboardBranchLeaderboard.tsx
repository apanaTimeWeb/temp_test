// components/AdminDashboardBranchLeaderboard.tsx
'use client';
import { AdminDashboardBranchLeaderboardRow } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/AdminDashboardBranchLeaderboardRow';
import { formatAdminDashboardCurrency } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/utils/formatAdminDashboardCurrency';
import {
  type AdminDashboardTimeRange,
  type BranchBenchmarkItem,
  useAdminDashboardBranchLeaderboard,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/hooks/useAdminDashboardBranchLeaderboard';
import { ArrowDown, ArrowUp, ArrowUpDown, Trophy } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';

export type { AdminDashboardTimeRange, BranchBenchmarkItem };

type SortMetric = 'profit' | 'occupancy' | 'renewal' | 'revenue' | 'expenses' | 'branch';

export function AdminDashboardBranchLeaderboard({
  timeRange = 'this_month',
  customStartDate,
  customEndDate,
}: {
  timeRange?: AdminDashboardTimeRange;
  customStartDate?: string;
  customEndDate?: string;
}) {
  const t = useTranslations('ADMIN_DASHBOARD');
  const locale = useLocale();
  const { liveBranches, currency } = useAdminDashboardBranchLeaderboard(timeRange, customStartDate, customEndDate);
  const [sortBy, setSortBy] = useState<SortMetric>('profit');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  const formatRupees = (amount: number) => formatAdminDashboardCurrency(amount, locale, currency);

  const toggleSort = (metric: SortMetric) => {
    if (sortBy === metric) {
      setSortDirection((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(metric);
      setSortDirection('desc');
    }
  };

  const adjustedBranches = useMemo(() => {
    return liveBranches.map((b) => ({
      ...b,
      revenueDisplay: b.revenueMtdRupees,
      expensesDisplay: b.expensesMtdRupees,
      profitDisplay: b.netProfitRupees,
    }));
  }, [liveBranches]);

  const sortedBranches = useMemo(() => {
    return [...adjustedBranches].sort((a, b) => {
      let diff = 0;
      if (sortBy === 'profit') diff = (a.profitDisplay ?? a.netProfitRupees) - (b.profitDisplay ?? b.netProfitRupees);
      else if (sortBy === 'occupancy') diff = a.occupancyRate - b.occupancyRate;
      else if (sortBy === 'renewal') diff = a.renewalRate - b.renewalRate;
      else if (sortBy === 'revenue') diff = (a.revenueDisplay ?? a.revenueMtdRupees) - (b.revenueDisplay ?? b.revenueMtdRupees);
      else if (sortBy === 'expenses') diff = (a.expensesDisplay ?? a.expensesMtdRupees) - (b.expensesDisplay ?? b.expensesMtdRupees);
      else if (sortBy === 'branch') return sortDirection === 'asc' ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name);
      return sortDirection === 'asc' ? diff : -diff;
    });
  }, [adjustedBranches, sortBy, sortDirection]);

  const periodLabel =
    timeRange === 'today'
      ? t('HORIZON_TODAY')
      : timeRange === 'this_week'
        ? t('HORIZON_THIS_WEEK')
        : timeRange === 'custom'
          ? customStartDate && customEndDate
            ? `${customStartDate} → ${customEndDate}`
            : t('HORIZON_CUSTOM_RANGE')
          : t('HORIZON_MTD');

  const renderSortableHeader = (metric: SortMetric, label: string, align: 'left' | 'right' | 'center' = 'left') => {
    const isActive = sortBy === metric;
    return (
      <th scope="col" aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined} className="p-3">
        <button
          type="button"
          onClick={() => toggleSort(metric)}
          className={`group inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded px-1 -mx-1 ${align === 'right' ? 'ml-auto' : align === 'center' ? 'mx-auto' : ''}`}
          aria-label={`${label}, sort ${isActive ? (sortDirection === 'asc' ? 'descending' : 'ascending') : 'ascending'}`}
        >
          <span>{label}</span>
          {isActive ? (
            sortDirection === 'asc' ? (
              <ArrowUp size={14} className="text-primary font-bold shrink-0" aria-hidden="true" />
            ) : (
              <ArrowDown size={14} className="text-primary font-bold shrink-0" aria-hidden="true" />
            )
          ) : (
            <ArrowUpDown size={14} className="text-text-secondary opacity-40 group-hover:opacity-100 motion-safe:transition-opacity shrink-0" aria-hidden="true" />
          )}
        </button>
      </th>
    );
  };

  return (
    <section aria-labelledby="branch-leaderboard-title" className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Trophy className="text-warning-text" size={20} aria-hidden="true" />
            <h2 id="branch-leaderboard-title" className="text-base sm:text-lg font-bold text-text-primary">
              {t('LEADERBOARD_PERF_TITLE')}
            </h2>
          </div>
          <p className="text-xs text-text-secondary mt-1">
            {t('LEADERBOARD_PERF_SUB', { period: periodLabel })}
          </p>
        </div>
      </div>

      <div className="space-y-3 md:hidden" aria-label={t('LEADERBOARD_MOBILE_CARDS_ARIA')}>
        {sortedBranches.map((item, index) => (
          <article key={item.id} className="rounded-xl border border-border bg-surface-highlight p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-text-primary">#{index + 1} · {item.name}</p>
                <p className="text-xs text-text-secondary">
                  {t('LEADERBOARD_COL_OCCUPANCY')}: {item.occupancyRate}% ({item.occupiedSeats}/{item.totalSeats} {t('LEADERBOARD_SEATS_UNIT')})
                </p>
              </div>
              <span className="font-mono text-sm font-bold text-success-text">
                {formatRupees(item.profitDisplay ?? item.netProfitRupees)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 border-t border-border pt-2 text-xs">
              <div>
                <span className="text-text-secondary block">{t('LEADERBOARD_COL_REVENUE_PERIOD', { period: periodLabel })}</span>
                <span className="font-mono font-semibold text-text-primary">{formatRupees(item.revenueDisplay ?? item.revenueMtdRupees)}</span>
              </div>
              <div className="text-right">
                <span className="text-text-secondary block">{t('LEADERBOARD_COL_EXPENSES_PERIOD', { period: periodLabel })}</span>
                <span className="font-mono font-semibold text-text-primary">{formatRupees(item.expensesDisplay ?? item.expensesMtdRupees)}</span>
              </div>
              <div>
                <span className="text-text-secondary block">{t('LEADERBOARD_COL_RENEWAL_PCT')}</span>
                <span className="font-mono font-semibold text-text-primary">{item.renewalRate}%</span>
              </div>
              <div className="text-right">
                <span className="text-text-secondary block">{t('LEADERBOARD_COL_BOTTLENECK_ALERT')}</span>
                <span className="font-medium text-warning-text">{item.topBottleneck}</span>
              </div>
            </div>
          </article>
        ))}
      </div>

      <div className="hidden md:block w-full overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="whitespace-nowrap">
            <tr className="border-b border-border bg-surface-highlight">
              <th scope="col" className="p-3.5 uppercase font-bold text-text-secondary">{t('COL_RANK')}</th>
              {renderSortableHeader('branch', t('COL_BRANCH'))}
              {renderSortableHeader('occupancy', t('LEADERBOARD_COL_OCCUPANCY'))}
              {renderSortableHeader('revenue', t('LEADERBOARD_COL_REVENUE_PERIOD', { period: periodLabel }), 'right')}
              {renderSortableHeader('expenses', t('LEADERBOARD_COL_EXPENSES_PERIOD', { period: periodLabel }), 'right')}
              {renderSortableHeader('profit', t('LEADERBOARD_COL_PROFIT_PERIOD', { period: periodLabel }), 'right')}
              {renderSortableHeader('renewal', t('LEADERBOARD_COL_RENEWAL_PCT'), 'center')}
              <th scope="col" className="p-3.5 uppercase font-bold text-text-secondary">{t('LEADERBOARD_COL_BOTTLENECK_ALERT')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {sortedBranches.map((item, index) => (
              <AdminDashboardBranchLeaderboardRow
                key={item.id}
                item={item}
                rank={index + 1}
                formatRupees={formatRupees}
              />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default AdminDashboardBranchLeaderboard;
