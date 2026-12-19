'use client';
// RESPONSIBILITY: Owns secondary report insights: revenue trend, student growth, and responsive branch summary.

import { ADMIN_DASHBOARD_REPORTS_ANALYTICS_PERIOD_LABEL_KEYS,ADMIN_DASHBOARD_REPORTS_ANALYTICS_RANGE_LABEL_KEYS } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/constants/admin_dashboard_reports.constants';
import type { AdminDashboardReportsAnalyticsBranchSummary as AdminDashboardReportsAnalyticsBranchSummaryRow,AdminDashboardReportsAnalyticsSecondaryInsightsSectionProps } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/types/AdminDashboardReportsComponentTypes';
import { adminDashboardReportsAnalyticsFormatCurrency,adminDashboardReportsAnalyticsFormatNumber,resolveAdminReportsChartPalette } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/utils/AdminDashboardReportsFormatters';
import AdminEmptyState from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveEmptyState';
import type { ApexOptions } from 'apexcharts';
import { Activity,ArrowDown,ArrowUp,ArrowUpDown,Building2,Trophy,Users } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';
import { useEffect,useMemo,useState } from 'react';

const BRANCH_SUMMARY_PAGE_SIZE = 10;

/** Accessible translated loading surface for the asynchronously loaded report charts. */
function AdminDashboardReportsAnalyticsChartLoadingState() {
  const t = useTranslations('ADMIN_REPORTS');
  return <div className="flex h-64 items-center justify-center rounded-md bg-skeleton-base motion-safe:animate-pulse" role="status" aria-busy="true"><span className="sr-only">{t('CHART_LOADING')}</span></div>;
}



const AdminDashboardReportsSecondaryInsightsApexChart = dynamic(() => import('react-apexcharts'), {
  ssr: false,
  loading: () => <AdminDashboardReportsAnalyticsChartLoadingState />,
});

export default function AdminDashboardReportsAnalyticsSecondaryInsightsSection({ data, range, locale, branches }: AdminDashboardReportsAnalyticsSecondaryInsightsSectionProps) {
  const t = useTranslations('ADMIN_REPORTS');
  const { resolvedTheme } = useTheme();
  const palette = resolveAdminReportsChartPalette(resolvedTheme);
  const selectedRangeLabel = t(ADMIN_DASHBOARD_REPORTS_ANALYTICS_RANGE_LABEL_KEYS[range]);
  const revenue = data.revenueTrend[range];
  const revenueOptions: ApexOptions = {
    chart: { type: 'line', toolbar: { show: false }, background: 'transparent', animations: { enabled: false } },
    colors: [palette.success], stroke: { curve: 'smooth', width: 3 }, markers: { size: 5, strokeColors: palette.surfaceBg, strokeWidth: 2 }, dataLabels: { enabled: false },
    xaxis: { categories: revenue.map((point) => { const key = ADMIN_DASHBOARD_REPORTS_ANALYTICS_PERIOD_LABEL_KEYS[point.month as keyof typeof ADMIN_DASHBOARD_REPORTS_ANALYTICS_PERIOD_LABEL_KEYS]; return key ? t(key) : point.month; }), labels: { style: { colors: palette.textSecondary } } },
    yaxis: { labels: { formatter: (value) => adminDashboardReportsAnalyticsFormatCurrency(Math.round(value), data.currencyCode, locale), style: { colors: palette.textSecondary } }, min: 0 },
    grid: { borderColor: palette.gridBorder }, tooltip: { y: { formatter: (value) => adminDashboardReportsAnalyticsFormatCurrency(Math.round(value ?? 0), data.currencyCode, locale) }, theme: palette.isDark ? 'dark' : 'light' },
    noData: { text: t('CHART_REVENUE_NO_DATA'), style: { color: palette.textSecondary } },
  };
  const revenueSeries = [{ name: t('SERIES_REVENUE'), data: revenue.map((point) => point.revenueMinor) }];
  const growth = data.studentGrowth[range];
  const growthOptions: ApexOptions = {
    chart: { type: 'bar', toolbar: { show: false }, background: 'transparent', animations: { enabled: false } },
    colors: [palette.info, palette.danger], plotOptions: { bar: { horizontal: false, columnWidth: '55%', borderRadius: 4 } }, dataLabels: { enabled: false },
    xaxis: { categories: growth.map((point) => { const key = ADMIN_DASHBOARD_REPORTS_ANALYTICS_PERIOD_LABEL_KEYS[point.month as keyof typeof ADMIN_DASHBOARD_REPORTS_ANALYTICS_PERIOD_LABEL_KEYS]; return key ? t(key) : point.month; }), labels: { style: { colors: palette.textSecondary } } },
    yaxis: { min: 0, labels: { formatter: (value) => adminDashboardReportsAnalyticsFormatNumber(Math.round(value), locale), style: { colors: palette.textSecondary } } },
    grid: { borderColor: palette.gridBorder }, legend: { labels: { colors: palette.textSecondary } },
    tooltip: { y: { formatter: (value) => adminDashboardReportsAnalyticsFormatNumber(Math.round(value ?? 0), locale) }, theme: palette.isDark ? 'dark' : 'light' },
    noData: { text: t('CHART_STUDENT_GROWTH_NO_DATA'), style: { color: palette.textSecondary } },
  };
  const growthSeries = [
    { name: t('SERIES_JOINED'), data: growth.map((point) => point.joined) },
    { name: t('SERIES_EXITED'), data: growth.map((point) => point.exited) },
  ];
  type BranchSortField = 'branch' | 'revenueMinor' | 'expenseMinor' | 'profit' | 'students' | 'occupancy';
  const [sortField, setSortField] = useState<BranchSortField>('profit');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [branchPage, setBranchPage] = useState(1);

  const toggleSort = (field: BranchSortField) => {
    if (sortField === field) setSortDirection((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    else { setSortField(field); setSortDirection('desc'); }
    setBranchPage(1);
  };

  const sortedBranches = useMemo(() => {
    return [...branches].sort((a, b) => {
      let diff = 0;
      if (sortField === 'branch') {
        const cmp = a.branch.localeCompare(b.branch, undefined, { numeric: true, sensitivity: 'base' });
        return sortDirection === 'asc' ? cmp : -cmp;
      }
      if (sortField === 'revenueMinor') diff = a.revenueMinor - b.revenueMinor;
      else if (sortField === 'expenseMinor') diff = a.expenseMinor - b.expenseMinor;
      else if (sortField === 'profit') diff = (a.revenueMinor - a.expenseMinor) - (b.revenueMinor - b.expenseMinor);
      else if (sortField === 'students') diff = a.students - b.students;
      else if (sortField === 'occupancy') diff = a.occupancy - b.occupancy;
      return sortDirection === 'asc' ? diff : -diff;
    });
  }, [branches, sortField, sortDirection]);

  const branchTotalPages = Math.max(1, Math.ceil(sortedBranches.length / BRANCH_SUMMARY_PAGE_SIZE));
  useEffect(() => {
    if (branchPage > branchTotalPages) setBranchPage(1);
  }, [branchPage, branchTotalPages]);

  const paginatedBranches = sortedBranches.slice(
    (branchPage - 1) * BRANCH_SUMMARY_PAGE_SIZE,
    branchPage * BRANCH_SUMMARY_PAGE_SIZE,
  );

  const renderSortableHeader = (field: BranchSortField, label: string) => {
    const isActive = sortField === field;
    return (
      <th scope="col" aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined} className="p-3 whitespace-nowrap">
        <button
          type="button"
          onClick={() => toggleSort(field)}
          className="group inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded px-1 -mx-1 motion-safe:transition-colors cursor-pointer"
          aria-label={`${label}, sort ${isActive ? (sortDirection === 'asc' ? 'descending' : 'ascending') : 'ascending'}`}
        >
          <span>{label}</span>
          {isActive ? (
            sortDirection === 'asc' ? (
              <ArrowUp className="text-primary font-bold shrink-0" size={14} aria-hidden="true" />
            ) : (
              <ArrowDown className="text-primary font-bold shrink-0" size={14} aria-hidden="true" />
            )
          ) : (
            <ArrowUpDown className="text-text-secondary opacity-40 group-hover:opacity-100 motion-safe:transition-opacity shrink-0" size={14} aria-hidden="true" />
          )}
        </button>
      </th>
    );
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card min-w-0" aria-labelledby="admin-reports-revenue-trend-title">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-success-bg border border-success text-success-text">
              <Activity size={18} strokeWidth={2.2} aria-hidden="true" />
            </div>
            <h2 id="admin-reports-revenue-trend-title" className="text-base font-bold text-text-primary tracking-tight">{t('REVENUE_TREND_TITLE', { range: selectedRangeLabel })}</h2>
          </div>
          <figure className="min-h-64" aria-labelledby="admin-reports-revenue-chart-caption">
            <AdminDashboardReportsSecondaryInsightsApexChart type="line" options={revenueOptions} series={revenueSeries} height={260} width="100%" />
            <figcaption id="admin-reports-revenue-chart-caption" className="sr-only">{t('REVENUE_CHART_CAPTION')}</figcaption>
          </figure>
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card min-w-0" aria-labelledby="admin-reports-student-growth-title">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-purple-bg border border-border text-purple">
              <Users size={18} strokeWidth={2.2} aria-hidden="true" />
            </div>
            <h2 id="admin-reports-student-growth-title" className="text-base font-bold text-text-primary tracking-tight">{t('STUDENT_GROWTH_TITLE')}</h2>
          </div>
          <figure className="min-h-64" aria-labelledby="admin-reports-student-growth-chart-caption">
            <AdminDashboardReportsSecondaryInsightsApexChart type="bar" options={growthOptions} series={growthSeries} height={260} width="100%" />
            <figcaption id="admin-reports-student-growth-chart-caption" className="sr-only">{t('STUDENT_GROWTH_CHART_CAPTION')}</figcaption>
          </figure>
        </section>
      </div>

      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card" aria-labelledby="admin-reports-branch-summary-title">
        <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-border">
          <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-primary-subtle border border-border-focus text-primary-text">
              <Building2 size={18} strokeWidth={2.2} aria-hidden="true" />
            </div>
            <h2 id="admin-reports-branch-summary-title" className="text-base font-bold text-text-primary tracking-tight">{t('BRANCH_SUMMARY_TITLE')}</h2>
          </div>
          <span className="text-xs font-semibold text-primary-text bg-primary-subtle border border-border-focus rounded-lg px-2.5 py-1 w-fit">{t('LEADERBOARD_BADGE')}</span>
        </div>

        {branches.length === 0 ? <AdminEmptyState title={t('BRANCH_SUMMARY_EMPTY_TITLE')} description={t('BRANCH_SUMMARY_EMPTY_DESCRIPTION')} /> : (
          <>
            <div className="grid gap-3 md:hidden">
              {paginatedBranches.map((row: AdminDashboardReportsAnalyticsBranchSummaryRow, index: number) => {
                const globalRank = (branchPage - 1) * BRANCH_SUMMARY_PAGE_SIZE + index + 1;
                return (
                <article key={`mobile-${row.branch}`} className="rounded-xl border border-border bg-surface-highlight p-4 shadow-card">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-text-primary">{row.branch}</h3>
                    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-bold border ${
                      globalRank === 1
                        ? 'bg-warning-bg text-warning-text border-warning'
                        : globalRank === 2
                        ? 'bg-surface-highlight text-text-primary border-border'
                        : globalRank === 3
                        ? 'bg-primary-subtle text-primary-text border-border-focus'
                        : 'bg-card text-text-secondary border-border'
                    }`}>
                      {globalRank === 1 ? <Trophy size={11} className="text-warning-text" aria-hidden="true" /> : null}
                      #{globalRank}
                    </span>
                  </div>
                  <dl className="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                    <div><dt className="text-text-secondary font-medium">{t('TABLE_REVENUE')}</dt><dd className="font-semibold text-text-primary mt-0.5">{adminDashboardReportsAnalyticsFormatCurrency(row.revenueMinor, data.currencyCode, locale)}</dd></div>
                    <div><dt className="text-text-secondary font-medium">{t('TABLE_EXPENSES')}</dt><dd className="font-semibold text-text-secondary mt-0.5">{adminDashboardReportsAnalyticsFormatCurrency(row.expenseMinor, data.currencyCode, locale)}</dd></div>
                    <div><dt className="text-text-secondary font-medium">{t('TABLE_NET_PROFIT')}</dt><dd className="font-bold text-success-text mt-0.5">{adminDashboardReportsAnalyticsFormatCurrency(row.revenueMinor - row.expenseMinor, data.currencyCode, locale)}</dd></div>
                    <div><dt className="text-text-secondary font-medium">{t('TABLE_STUDENTS')}</dt><dd className="font-semibold text-text-primary mt-0.5">{adminDashboardReportsAnalyticsFormatNumber(row.students, locale)}</dd></div>
                    <div className="sm:col-span-2"><dt className="text-text-secondary font-medium">{t('TABLE_OCCUPANCY')}</dt><dd className="font-bold text-info-text mt-0.5">{adminDashboardReportsAnalyticsFormatNumber(row.occupancy, locale)}%</dd></div>
                  </dl>
                </article>
                );
              })}
            </div>

            <div className="w-full hidden overflow-x-auto md:block rounded-xl border border-border">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="h-11 bg-surface-highlight uppercase text-badge text-text-secondary font-bold border-b border-border">
                    {renderSortableHeader('branch', t('TABLE_BRANCH'))}
                    {renderSortableHeader('revenueMinor', t('TABLE_REVENUE'))}
                    {renderSortableHeader('expenseMinor', t('TABLE_EXPENSES'))}
                    {renderSortableHeader('profit', t('TABLE_NET_PROFIT'))}
                    {renderSortableHeader('students', t('TABLE_STUDENTS'))}
                    {renderSortableHeader('occupancy', t('TABLE_OCCUPANCY'))}
                  </tr>
                </thead>
                <tbody>{paginatedBranches.map((row: AdminDashboardReportsAnalyticsBranchSummaryRow, index: number) => {
                  const profit = row.revenueMinor - row.expenseMinor;
                  const globalRank = (branchPage - 1) * BRANCH_SUMMARY_PAGE_SIZE + index + 1;
                  return (
                    <tr key={row.branch} className="h-12 border-b border-border text-text-primary hover:bg-surface-hover motion-safe:transition-colors">
                      <th scope="row" className="p-3 font-medium text-text-primary">
                        <div className="flex items-center gap-2.5">
                          <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-bold border ${
                            globalRank === 1
                              ? 'bg-warning-bg text-warning-text border-warning shadow-card'
                              : globalRank === 2
                              ? 'bg-surface-highlight text-text-primary border-border'
                              : globalRank === 3
                              ? 'bg-primary-subtle text-primary-text border-border-focus'
                              : 'bg-card text-text-secondary border-border'
                          }`}>
                            {globalRank === 1 ? <Trophy size={11} className="text-warning-text" aria-hidden="true" /> : null}
                            #{globalRank}
                          </span>
                          <span className="font-bold text-text-primary">{row.branch}</span>
                        </div>
                      </th>
                      <td className="p-3 font-semibold text-text-primary">{adminDashboardReportsAnalyticsFormatCurrency(row.revenueMinor, data.currencyCode, locale)}</td>
                      <td className="p-3 font-medium text-text-secondary">{adminDashboardReportsAnalyticsFormatCurrency(row.expenseMinor, data.currencyCode, locale)}</td>
                      <td className="p-3 font-bold text-success-text">{adminDashboardReportsAnalyticsFormatCurrency(profit, data.currencyCode, locale)}</td>
                      <td className="p-3 font-semibold text-text-primary">{adminDashboardReportsAnalyticsFormatNumber(row.students, locale)}</td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <div className="h-2 min-w-24 flex-1 overflow-hidden rounded-full bg-surface-highlight">
                            <div
                              className={`h-full rounded-full bg-primary admin-dynamic-width-${Math.min(100, Math.max(0, Math.round(row.occupancy)))}`}
                            />
                          </div>
                          <span className="text-xs font-bold text-info-text tabular-nums">{adminDashboardReportsAnalyticsFormatNumber(row.occupancy, locale)}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}</tbody>
              </table>
            </div>
            {branchTotalPages > 1 && (
              <div className="mt-4 flex items-center justify-between pt-3 border-t border-border">
                <span className="text-xs text-text-secondary">{branchPage} / {branchTotalPages}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Previous page"
                    disabled={branchPage <= 1}
                    onClick={() => setBranchPage((p) => Math.max(1, p - 1))}
                    className="min-h-11 min-w-11 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    aria-label="Next page"
                    disabled={branchPage >= branchTotalPages}
                    onClick={() => setBranchPage((p) => Math.min(branchTotalPages, p + 1))}
                    className="min-h-11 min-w-11 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    ›
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}


export type { AdminDashboardReportsAnalyticsSecondaryInsightsSectionProps };
