'use client';
// RESPONSIBILITY: Renders responsive, sortable, paginated branch summary table and mobile cards with native accessible occupancy meters.
import { ADMIN_DASHBOARD_REPORTS_BRANCH_PAGE_SIZE } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/constants/admin_dashboard_reports.constants';
import type {
  AdminDashboardReportsAnalyticsBranchSummary,
  AdminDashboardReportsBranchSortField,
  AdminDashboardReportsBranchSummaryTableProps,
  AdminDashboardReportsSortDirection,
} from '@/app/frontend_admin/admin_dashboard/dashboard_reports/types/AdminDashboardReportsComponentTypes';
import {
  adminDashboardReportsAnalyticsFormatCurrency,
  adminDashboardReportsAnalyticsFormatNumber,
} from '@/app/frontend_admin/admin_dashboard/dashboard_reports/utils/AdminDashboardReportsFormatters';
import AdminEmptyState from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveEmptyState';
import { ArrowDown, ArrowUp, ArrowUpDown, Trophy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';

function getRankBadgeClass(globalRank: number): string {
  if (globalRank === 1) return 'bg-warning-bg text-warning-text border-warning shadow-card';
  if (globalRank === 2) return 'bg-surface-highlight text-text-primary border-border';
  if (globalRank === 3) return 'bg-primary-subtle text-primary-text border-border-focus';
  return 'bg-card text-text-secondary border-border';
}

/** Displays sortable, paginated branch summary metrics for both mobile cards and desktop table. */
export function AdminDashboardReportsBranchSummaryTable({
  branches,
  currencyCode,
  locale,
}: AdminDashboardReportsBranchSummaryTableProps) {
  const t = useTranslations('ADMIN_REPORTS');
  const [sortField, setSortField] = useState<AdminDashboardReportsBranchSortField>('profit');
  const [sortDirection, setSortDirection] = useState<AdminDashboardReportsSortDirection>('desc');
  const [branchPage, setBranchPage] = useState(1);

  const toggleSort = (field: AdminDashboardReportsBranchSortField) => {
    if (sortField === field) setSortDirection((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    else {
      setSortField(field);
      setSortDirection('desc');
    }
    setBranchPage(1);
  };

  const getBranchProfit = (row: AdminDashboardReportsAnalyticsBranchSummary): number =>
    row.revenueMinor - row.expenseMinor - (row.refundMinor ?? 0);

  const profitRankMap = useMemo(() => {
    const map = new Map<string, number>();
    const ranked = [...branches].sort((a, b) => {
      const diff = getBranchProfit(b) - getBranchProfit(a);
      if (diff !== 0) return diff;
      return a.branch.localeCompare(b.branch, locale, { numeric: true, sensitivity: 'base' });
    });
    ranked.forEach((row, idx) => {
      map.set(row.branchId ?? row.branch, idx + 1);
    });
    return map;
  }, [branches, locale]);

  const sortedBranches = useMemo(() => {
    return [...branches].sort((a, b) => {
      let diff = 0;
      if (sortField === 'branch') {
        const cmp = a.branch.localeCompare(b.branch, locale, { numeric: true, sensitivity: 'base' });
        return sortDirection === 'asc' ? cmp : -cmp;
      }
      if (sortField === 'revenueMinor') diff = a.revenueMinor - b.revenueMinor;
      else if (sortField === 'expenseMinor') diff = a.expenseMinor - b.expenseMinor;
      else if (sortField === 'profit') diff = getBranchProfit(a) - getBranchProfit(b);
      else if (sortField === 'students') diff = a.students - b.students;
      else if (sortField === 'occupancy') diff = a.occupancy - b.occupancy;
      return sortDirection === 'asc' ? diff : -diff;
    });
  }, [branches, locale, sortField, sortDirection]);

  const branchTotalPages = Math.max(1, Math.ceil(sortedBranches.length / ADMIN_DASHBOARD_REPORTS_BRANCH_PAGE_SIZE));
  useEffect(() => {
    if (branchPage > branchTotalPages) setBranchPage(1);
  }, [branchPage, branchTotalPages]);

  const paginatedBranches = sortedBranches.slice(
    (branchPage - 1) * ADMIN_DASHBOARD_REPORTS_BRANCH_PAGE_SIZE,
    branchPage * ADMIN_DASHBOARD_REPORTS_BRANCH_PAGE_SIZE,
  );

  const renderSortableHeader = (field: AdminDashboardReportsBranchSortField, label: string) => {
    const isActive = sortField === field;
    const ariaLabel = isActive && sortDirection === 'asc'
      ? t('SORT_HEADER_DESC_ARIA', { label })
      : t('SORT_HEADER_ASC_ARIA', { label });
    return (
      <th scope="col" aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined} className="p-3 whitespace-nowrap">
        <button
          type="button"
          onClick={() => toggleSort(field)}
          className="group inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1 -mx-1 motion-safe:transition-colors cursor-pointer"
          aria-label={ariaLabel}
        >
          <span>{label}</span>
          {isActive ? (
            sortDirection === 'asc' ? (
              <ArrowUp className="text-primary-text shrink-0" size={18} strokeWidth={2} aria-hidden="true" />
            ) : (
              <ArrowDown className="text-primary-text shrink-0" size={18} strokeWidth={2} aria-hidden="true" />
            )
          ) : (
            <ArrowUpDown className="text-text-secondary opacity-40 group-hover:opacity-100 motion-safe:transition-opacity shrink-0" size={18} strokeWidth={2} aria-hidden="true" />
          )}
        </button>
      </th>
    );
  };

  if (branches.length === 0) {
    return <AdminEmptyState title={t('BRANCH_SUMMARY_EMPTY_TITLE')} description={t('BRANCH_SUMMARY_EMPTY_DESCRIPTION')} />;
  }

  return (
    <>
      <div className="grid gap-3 md:hidden print:hidden">
        {paginatedBranches.map((row: AdminDashboardReportsAnalyticsBranchSummary, index: number) => {
          const displayIdx = (branchPage - 1) * ADMIN_DASHBOARD_REPORTS_BRANCH_PAGE_SIZE + index + 1;
          const profitRank = profitRankMap.get(row.branchId ?? row.branch) ?? displayIdx;
          const profit = getBranchProfit(row);
          const clampedOccupancy = Math.min(100, Math.max(0, Math.round(row.occupancy)));
          const rowKey = row.branchId ?? `${row.branch}-${displayIdx}`;
          return (
            <article key={`mobile-${rowKey}`} className="rounded-xl border border-border bg-surface-highlight p-4 shadow-card">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-text-primary break-words">{row.branch}</h3>
                <span className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-xs font-bold border ${getRankBadgeClass(profitRank)}`}>
                  {profitRank === 1 ? <Trophy size={12} strokeWidth={2} className="text-warning-text" aria-hidden="true" /> : null}
                  #{profitRank}
                </span>
              </div>
              <dl className="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                <div><dt className="text-text-secondary font-medium">{t('TABLE_REVENUE')}</dt><dd className="font-semibold text-text-primary mt-0.5 tabular-nums">{adminDashboardReportsAnalyticsFormatCurrency(row.revenueMinor, currencyCode, locale)}</dd></div>
                <div><dt className="text-text-secondary font-medium">{t('TABLE_EXPENSES')}</dt><dd className="font-semibold text-text-secondary mt-0.5 tabular-nums">{adminDashboardReportsAnalyticsFormatCurrency(row.expenseMinor, currencyCode, locale)}</dd></div>
                <div><dt className="text-text-secondary font-medium">{t('TABLE_NET_PROFIT')}</dt><dd className={`font-bold mt-0.5 tabular-nums ${profit >= 0 ? 'text-success-text' : 'text-danger-text'}`}>{adminDashboardReportsAnalyticsFormatCurrency(profit, currencyCode, locale)}</dd></div>
                <div><dt className="text-text-secondary font-medium">{t('TABLE_STUDENTS')}</dt><dd className="font-semibold text-text-primary mt-0.5 tabular-nums">{adminDashboardReportsAnalyticsFormatNumber(row.students, locale)}</dd></div>
                <div className="sm:col-span-2">
                  <dt className="text-text-secondary font-medium">{t('TABLE_OCCUPANCY')}</dt>
                  <dd className="mt-1 flex items-center gap-2">
                    <progress
                      value={clampedOccupancy}
                      max={100}
                      aria-label={t('OCCUPANCY_PROGRESS_ARIA', { name: row.branch, percent: clampedOccupancy })}
                      className="block h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-card accent-primary"
                    />
                    <span className="font-bold text-info-text tabular-nums">{adminDashboardReportsAnalyticsFormatNumber(row.occupancy, locale)}%</span>
                  </dd>
                </div>
              </dl>
            </article>
          );
        })}
      </div>

      <div className="w-full hidden overflow-x-auto md:block print:block print:overflow-visible rounded-xl border border-border">
        <p className="hidden print:block px-3 py-2 text-xs font-semibold text-text-primary border-b border-border">
          {t('BRANCH_SUMMARY_PRINT_HEADER', { currency: currencyCode, date: new Date().toLocaleDateString(locale) })}
        </p>
        <table className="w-full text-start text-sm">
          <thead className="sticky top-0 z-10 bg-surface-highlight print:static">
            <tr className="h-11 bg-surface-highlight uppercase text-xs text-text-secondary font-bold border-b border-border">
              {renderSortableHeader('branch', t('TABLE_BRANCH'))}
              {renderSortableHeader('revenueMinor', t('TABLE_REVENUE'))}
              {renderSortableHeader('expenseMinor', t('TABLE_EXPENSES'))}
              {renderSortableHeader('profit', t('TABLE_NET_PROFIT'))}
              {renderSortableHeader('students', t('TABLE_STUDENTS'))}
              {renderSortableHeader('occupancy', t('TABLE_OCCUPANCY'))}
            </tr>
          </thead>
          <tbody>
            {paginatedBranches.map((row: AdminDashboardReportsAnalyticsBranchSummary, index: number) => {
              const profit = getBranchProfit(row);
              const displayIdx = (branchPage - 1) * ADMIN_DASHBOARD_REPORTS_BRANCH_PAGE_SIZE + index + 1;
              const profitRank = profitRankMap.get(row.branchId ?? row.branch) ?? displayIdx;
              const clampedOccupancy = Math.min(100, Math.max(0, Math.round(row.occupancy)));
              const rowKey = row.branchId ?? `${row.branch}-${displayIdx}`;
              return (
                <tr key={rowKey} className="h-12 border-b border-border text-text-primary hover:bg-surface-hover motion-safe:transition-colors">
                  <th scope="row" className="p-3 font-medium text-text-primary">
                    <div className="flex items-center gap-2.5">
                      <span className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-xs font-bold border ${getRankBadgeClass(profitRank)}`}>
                        {profitRank === 1 ? <Trophy size={12} strokeWidth={2} className="text-warning-text" aria-hidden="true" /> : null}
                        #{profitRank}
                      </span>
                      <span className="font-bold text-text-primary break-words">{row.branch}</span>
                    </div>
                  </th>
                  <td className="p-3 font-semibold text-text-primary tabular-nums">{adminDashboardReportsAnalyticsFormatCurrency(row.revenueMinor, currencyCode, locale)}</td>
                  <td className="p-3 font-medium text-text-secondary tabular-nums">{adminDashboardReportsAnalyticsFormatCurrency(row.expenseMinor, currencyCode, locale)}</td>
                  <td className={`p-3 font-bold tabular-nums ${profit >= 0 ? 'text-success-text' : 'text-danger-text'}`}>{adminDashboardReportsAnalyticsFormatCurrency(profit, currencyCode, locale)}</td>
                  <td className="p-3 font-semibold text-text-primary tabular-nums">{adminDashboardReportsAnalyticsFormatNumber(row.students, locale)}</td>
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <progress
                        value={clampedOccupancy}
                        max={100}
                        aria-label={t('OCCUPANCY_PROGRESS_ARIA', { name: row.branch, percent: clampedOccupancy })}
                        className="block h-2 min-w-24 flex-1 overflow-hidden rounded-full bg-surface-highlight accent-primary"
                      />
                      <span className="text-xs font-bold text-info-text tabular-nums">{adminDashboardReportsAnalyticsFormatNumber(row.occupancy, locale)}%</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {branchTotalPages > 1 && (
        <div className="mt-4 flex items-center justify-between pt-3 border-t border-border">
          <span className="text-xs text-text-secondary tabular-nums">{branchPage} / {branchTotalPages}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={t('PAGINATION_PREV_ARIA')}
              disabled={branchPage <= 1}
              onClick={() => setBranchPage((p) => Math.max(1, p - 1))}
              className="min-h-11 min-w-11 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              ‹
            </button>
            <button
              type="button"
              aria-label={t('PAGINATION_NEXT_ARIA')}
              disabled={branchPage >= branchTotalPages}
              onClick={() => setBranchPage((p) => Math.min(branchTotalPages, p + 1))}
              className="min-h-11 min-w-11 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              ›
            </button>
          </div>
        </div>
      )}
    </>
  );
}
