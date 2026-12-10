// components/AdminDashboardBranchLeaderboard.tsx
'use client';
import { AdminDashboardBranchLeaderboardRow } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/AdminDashboardBranchLeaderboardRow';
import { getAdminDashboardTimeMultiplier } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/constants/AdminDashboardOverviewConstants';
import { formatAdminDashboardCurrency } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/utils/formatAdminDashboardCurrency';
import { apiFetch } from '@/lib/api';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { ArrowDown, ArrowUp, ArrowUpDown, Trophy } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';

export type AdminDashboardTimeRange = 'today' | 'this_week' | 'this_month' | 'custom';

export interface BranchBenchmarkItem {
  id: string;
  name: string;
  city: string;
  managerName: string;
  totalSeats: number;
  occupiedSeats: number;
  occupancyRate: number; // percentage (e.g. 92)
  revenueMtdRupees: number; // in ₹
  expensesMtdRupees: number; // in ₹
  netProfitRupees: number; // in ₹
  renewalRate: number; // percentage (e.g. 88)
  topBottleneck: string;
  revenueDisplay?: number;
  expensesDisplay?: number;
  profitDisplay?: number;
}

export const BRANCH_BENCHMARK_DATA: BranchBenchmarkItem[] = [
  {
    id: 'br-laxmi-nagar',
    name: 'Laxmi Nagar Hub',
    city: 'East Delhi',
    managerName: 'Priya Verma',
    totalSeats: 120,
    occupiedSeats: 110,
    occupancyRate: 92,
    revenueMtdRupees: 165000,
    expensesMtdRupees: 35000,
    netProfitRupees: 130000,
    renewalRate: 88,
    topBottleneck: 'Night Shift Vacancy (28 seats available 10PM-6AM)',
  },
  {
    id: 'br-karol-bagh',
    name: 'Karol Bagh Central',
    city: 'Central Delhi',
    managerName: 'Rahul Sharma',
    totalSeats: 100,
    occupiedSeats: 89,
    occupancyRate: 89,
    revenueMtdRupees: 210000,
    expensesMtdRupees: 58000,
    netProfitRupees: 152000,
    renewalRate: 84,
    topBottleneck: 'Silent Zone AC Servicing Overdue',
  },
  {
    id: 'br-mukherjee-nagar',
    name: 'Mukherjee Nagar Study Center',
    city: 'North Delhi',
    managerName: 'Vikas Kumar',
    totalSeats: 150,
    occupiedSeats: 129,
    occupancyRate: 86,
    revenueMtdRupees: 180000,
    expensesMtdRupees: 44000,
    netProfitRupees: 136000,
    renewalRate: 79,
    topBottleneck: 'Weekend Full-Day Attendance Drop (-38%)',
  },
  {
    id: 'br-noida-62',
    name: 'Noida Sector 62 Campus',
    city: 'Noida (NCR)',
    managerName: 'Sunita Rao',
    totalSeats: 100,
    occupiedSeats: 58,
    occupancyRate: 58,
    revenueMtdRupees: 78000,
    expensesMtdRupees: 42000,
    netProfitRupees: 36000,
    renewalRate: 45,
    topBottleneck: 'Expired Unrenewed Members (42 unrenewed leads)',
  },
];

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
  const isDemoMode = isFrontendDemoModeEnabled();
  const [liveBranches, setLiveBranches] = useState<BranchBenchmarkItem[]>([]);
  const [sortBy, setSortBy] = useState<SortMetric>('profit');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    const apiRange = timeRange === 'this_month' ? 'thisMonth' : 'thisMonth';
    void apiFetch<{
      branchSummary?: Array<{
        branchId?: string;
        branchName?: string;
        activeMembers?: number;
        occupiedSeats?: number;
        totalSeats?: number;
        revenueMinor?: string;
      }>;
    }>(`/api/v1/admin/reports?range=${apiRange}`, { method: 'GET' })
      .then((res) => {
        if (!active || !res.success || !res.data || !Array.isArray(res.data.branchSummary)) return;
        const mapped: BranchBenchmarkItem[] = res.data.branchSummary.map((row) => {
          const totalSeats = Number(row.totalSeats ?? 0);
          const occupiedSeats = Number(row.occupiedSeats ?? 0);
          const revRupees = Math.round(Number(row.revenueMinor ?? 0) / 100);
          return {
            id: String(row.branchId ?? row.branchName ?? ''),
            name: String(row.branchName ?? 'Branch'),
            city: '—',
            managerName: '—',
            totalSeats,
            occupiedSeats,
            occupancyRate: totalSeats > 0 ? Math.round((occupiedSeats / totalSeats) * 100) : 0,
            revenueMtdRupees: Number.isFinite(revRupees) ? revRupees : 0,
            expensesMtdRupees: 0,
            netProfitRupees: Number.isFinite(revRupees) ? revRupees : 0,
            renewalRate: 0,
            topBottleneck: occupiedSeats === 0 && totalSeats > 0 ? 'Low seat occupancy' : '—',
          };
        });
        setLiveBranches(mapped);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [isDemoMode, timeRange]);

  const formatRupees = (amount: number) => formatAdminDashboardCurrency(amount, locale);

  const toggleSort = (metric: SortMetric) => {
    if (sortBy === metric) {
      setSortDirection((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(metric);
      setSortDirection('desc');
    }
  };

  const multiplier = getAdminDashboardTimeMultiplier(timeRange, customStartDate, customEndDate);

  const adjustedBranches = useMemo(() => {
    const source = isDemoMode ? BRANCH_BENCHMARK_DATA : liveBranches;
    return source.map((b) => ({
      ...b,
      revenueDisplay: Math.round(b.revenueMtdRupees * multiplier),
      expensesDisplay: Math.round(b.expensesMtdRupees * multiplier),
      profitDisplay: Math.round(b.netProfitRupees * multiplier),
    }));
  }, [isDemoMode, liveBranches, multiplier]);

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

      <div className="w-full overflow-x-auto rounded-xl border border-border">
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
