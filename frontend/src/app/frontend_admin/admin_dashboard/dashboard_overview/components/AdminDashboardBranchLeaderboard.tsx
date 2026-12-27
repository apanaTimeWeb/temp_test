'use client';
// RESPONSIBILITY: Displays sortable, responsive multi-branch leaderboard with skeleton, empty, error+retry, and virtualized >50-row rendering.
import { AdminDashboardBranchLeaderboardMobileCards } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/AdminDashboardBranchLeaderboardMobileCards';
import { AdminDashboardBranchLeaderboardRow } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/AdminDashboardBranchLeaderboardRow';
import {
  ADMIN_DASHBOARD_LEADERBOARD_ESTIMATED_ROW_HEIGHT,
  ADMIN_DASHBOARD_SKELETON_KEYS,
  ADMIN_DASHBOARD_VIRTUALIZATION_THRESHOLD,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/constants/admin_dashboard_overview.constants';
import { useAdminDashboardBranchLeaderboard } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/hooks/useAdminDashboardBranchLeaderboard';
import type {
  AdminDashboardBranchLeaderboardProps,
  AdminDashboardSortDirection,
  AdminDashboardSortMetric,
  AdminDashboardTimeRange,
  BranchBenchmarkItem,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/types/admin_dashboard_overview.types';
import { formatAdminDashboardCurrencyMinor } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/utils/formatAdminDashboardCurrency';
import { useVirtualizer } from '@tanstack/react-virtual';
import { AlertTriangle, ArrowDown, ArrowUp, ArrowUpDown, Building2, RefreshCw, Trophy } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useRef, useState } from 'react';

export type { AdminDashboardTimeRange, BranchBenchmarkItem };

/** Renders comparative branch performance leaderboard with full async states and virtualization >50 rows. */
export function AdminDashboardBranchLeaderboard({
  timeRange = 'this_month',
  customStartDate,
  customEndDate,
}: AdminDashboardBranchLeaderboardProps) {
  const t = useTranslations('ADMIN_DASHBOARD');
  const locale = useLocale();
  const { liveBranches, currency, isPending, isError, isCustomRangeInvalid, errorMessage, handleRetry } =
    useAdminDashboardBranchLeaderboard(timeRange, customStartDate, customEndDate);
  const [sortBy, setSortBy] = useState<AdminDashboardSortMetric>('profit');
  const [sortDirection, setSortDirection] = useState<AdminDashboardSortDirection>('desc');
  const virtualParentRef = useRef<HTMLDivElement | null>(null);

  const formatAmount = (amount: bigint) => formatAdminDashboardCurrencyMinor(amount, locale, currency);

  const toggleSort = (metric: AdminDashboardSortMetric) => {
    if (sortBy === metric) setSortDirection((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    else {
      setSortBy(metric);
      setSortDirection('desc');
    }
  };

  const compareBigInt = (a: bigint, b: bigint): number => (a < b ? -1 : a > b ? 1 : 0);

  const sortedBranches = useMemo(() => {
    return [...liveBranches]
      .sort((a, b) => {
        let diff = 0;
        if (sortBy === 'profit') diff = compareBigInt(a.profitMinor, b.profitMinor);
        else if (sortBy === 'occupancy') diff = a.occupancyRate - b.occupancyRate;
        else if (sortBy === 'activeMembers') diff = a.activeMemberPercent - b.activeMemberPercent;
        else if (sortBy === 'revenue') diff = compareBigInt(a.revenueMinor, b.revenueMinor);
        else if (sortBy === 'expenses') diff = compareBigInt(a.expensesMinor, b.expensesMinor);
        else if (sortBy === 'branch') return sortDirection === 'asc' ? a.name.localeCompare(b.name, locale) : b.name.localeCompare(a.name, locale);
        return sortDirection === 'asc' ? diff : -diff;
      });
  }, [liveBranches, locale, sortBy, sortDirection]);

  const shouldVirtualize = sortedBranches.length > ADMIN_DASHBOARD_VIRTUALIZATION_THRESHOLD;
  const rowVirtualizer = useVirtualizer({
    count: shouldVirtualize ? sortedBranches.length : 0,
    getScrollElement: () => virtualParentRef.current,
    estimateSize: () => ADMIN_DASHBOARD_LEADERBOARD_ESTIMATED_ROW_HEIGHT,
    overscan: 10,
  });

  const periodLabel =
    timeRange === 'today' ? t('HORIZON_TODAY') : timeRange === 'this_week' ? t('HORIZON_THIS_WEEK') : timeRange === 'custom'
      ? (customStartDate && customEndDate ? `${customStartDate} → ${customEndDate}` : t('HORIZON_CUSTOM_RANGE'))
      : t('HORIZON_MTD');

  const renderSortableHeader = (metric: AdminDashboardSortMetric, label: string, align: 'start' | 'end' | 'center' = 'start') => {
    const isActive = sortBy === metric;
    const ariaLabel = isActive && sortDirection === 'asc' ? t('SORT_HEADER_DESC_ARIA', { label }) : t('SORT_HEADER_ASC_ARIA', { label });
    const alignClass = align === 'end' ? 'ms-auto' : align === 'center' ? 'mx-auto' : '';
    return (
      <th scope="col" aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined} className="px-2.5 py-3 lg:px-3.5 align-middle">
        <button
          type="button"
          onClick={() => toggleSort(metric)}
          className={`group inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1 -mx-1 cursor-pointer leading-tight ${alignClass}`}
          aria-label={ariaLabel}
        >
          <span className="break-words">{label}</span>
          {isActive ? (
            sortDirection === 'asc' ? <ArrowUp size={18} strokeWidth={2} className="text-primary-text shrink-0" aria-hidden="true" /> : <ArrowDown size={18} strokeWidth={2} className="text-primary-text shrink-0" aria-hidden="true" />
          ) : (
            <ArrowUpDown size={18} strokeWidth={2} className="text-text-secondary opacity-40 group-hover:opacity-100 motion-safe:transition-opacity shrink-0" aria-hidden="true" />
          )}
        </button>
      </th>
    );
  };

  const renderBodyContent = () => {
    if (isCustomRangeInvalid) {
      return <div role="alert" className="rounded-xl border border-danger bg-danger-bg px-4 py-3 text-xs font-medium text-danger-text">{t('CUSTOM_DATE_INVALID_RANGE')}</div>;
    }
    if (isPending) {
      return (
        <div aria-busy="true" className="min-h-64 space-y-3">
          <span className="sr-only">{t('LOADING_LEADERBOARD_LABEL')}</span>
          {ADMIN_DASHBOARD_SKELETON_KEYS.map((key) => <div key={key} aria-hidden="true" className="h-12 w-full rounded-xl bg-skeleton-base motion-safe:animate-pulse" />)}
        </div>
      );
    }
    if (isError) {
      return (
        <div role="alert" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg p-4 text-danger-text">
          <div className="flex items-start gap-2.5 min-w-0">
            <AlertTriangle size={18} strokeWidth={2} className="shrink-0 mt-0.5" aria-hidden="true" />
            <span className="text-xs font-medium break-words">{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={handleRetry}
            data-testid="admin_dashboard_dashboard_overview-leaderboard-retry"
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-danger bg-card px-3.5 py-2 text-xs font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('ROUTE_ERROR_RETRY')}</span>
          </button>
        </div>
      );
    }
    if (sortedBranches.length === 0) {
      return (
        <div className="flex min-h-48 flex-col items-center justify-center gap-2 rounded-xl border border-border bg-surface-highlight p-8 text-center">
          <Building2 size={18} strokeWidth={2} className="text-text-secondary" aria-hidden="true" />
          <h3 className="text-sm font-bold text-text-primary">{t('LEADERBOARD_EMPTY_TITLE')}</h3>
          <p className="text-xs text-text-secondary max-w-md break-words">{t('LEADERBOARD_EMPTY_DESC')}</p>
        </div>
      );
    }

    const allRankedItems = sortedBranches.map((item, idx) => ({ item, rank: idx + 1 }));
    const virtualItems = shouldVirtualize ? rowVirtualizer.getVirtualItems() : [];
    const visibleItems = shouldVirtualize
      ? virtualItems.map((vRow) => allRankedItems[vRow.index]!).filter(Boolean)
      : allRankedItems;
    const totalVirtualHeight = shouldVirtualize ? rowVirtualizer.getTotalSize() : 0;
    const paddingTop = shouldVirtualize && virtualItems.length > 0 ? virtualItems[0]!.start : 0;
    const paddingBottom =
      shouldVirtualize && virtualItems.length > 0
        ? Math.max(0, totalVirtualHeight - virtualItems[virtualItems.length - 1]!.end)
        : 0;

    return (
      <>
        <AdminDashboardBranchLeaderboardMobileCards items={allRankedItems} periodLabel={periodLabel} formatAmount={formatAmount} />
        <div ref={virtualParentRef} className={`isolate hidden md:block w-full overflow-x-auto rounded-xl border border-border ${shouldVirtualize ? 'max-h-96 overflow-y-auto' : ''}`}>
          <table className="w-full text-start text-xs border-collapse">
            <thead className="sticky top-0 z-10 bg-surface-highlight">
              <tr className="border-b border-border bg-surface-highlight">
                <th scope="col" className="px-2 py-3 lg:px-3.5 uppercase font-bold text-text-secondary text-center whitespace-nowrap">{t('COL_RANK')}</th>
                {renderSortableHeader('branch', t('COL_BRANCH'))}
                {renderSortableHeader('occupancy', t('LEADERBOARD_COL_OCCUPANCY'))}
                {renderSortableHeader('revenue', t('LEADERBOARD_COL_REVENUE_PERIOD', { period: periodLabel }), 'end')}
                {renderSortableHeader('expenses', t('LEADERBOARD_COL_EXPENSES_PERIOD', { period: periodLabel }), 'end')}
                {renderSortableHeader('profit', t('LEADERBOARD_COL_PROFIT_PERIOD', { period: periodLabel }), 'end')}
                {renderSortableHeader('activeMembers', t('LEADERBOARD_ACTIVE_MEMBER_PCT'), 'center')}
                <th scope="col" className="sticky end-0 z-20 border-s border-border bg-surface-highlight px-2.5 py-3 lg:px-3.5 uppercase font-bold text-text-secondary min-w-36 max-w-48 lg:min-w-40 lg:max-w-56 leading-tight">{t('LEADERBOARD_COL_BOTTLENECK_ALERT')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paddingTop > 0 && <tr aria-hidden="true"><td colSpan={8} style={{ height: paddingTop }} /></tr>}
              {visibleItems.map(({ item, rank }) => <AdminDashboardBranchLeaderboardRow key={item.id} item={item} rank={rank} formatAmount={formatAmount} />)}
              {paddingBottom > 0 && <tr aria-hidden="true"><td colSpan={8} style={{ height: paddingBottom }} /></tr>}
            </tbody>
          </table>
        </div>
      </>
    );
  };

  return (
    <section aria-labelledby="branch-leaderboard-title" className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card space-y-4 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Trophy className="text-warning-text shrink-0" size={18} strokeWidth={2} aria-hidden="true" />
            <h2 id="branch-leaderboard-title" className="text-base sm:text-lg font-bold text-text-primary break-words">{t('LEADERBOARD_PERF_TITLE')}</h2>
          </div>
          <p className="text-xs text-text-secondary mt-1 break-words">{t('LEADERBOARD_PERF_SUB', { period: periodLabel })}</p>
        </div>
      </div>
      {renderBodyContent()}
    </section>
  );
}

export default AdminDashboardBranchLeaderboard;
