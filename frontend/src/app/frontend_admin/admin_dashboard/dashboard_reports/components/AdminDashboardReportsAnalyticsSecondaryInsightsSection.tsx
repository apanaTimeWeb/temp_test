'use client';
// RESPONSIBILITY: Owns secondary report insights: revenue trend, student growth charts, and branch summary container.
import { AdminDashboardReportsBranchSummaryTable } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/components/AdminDashboardReportsBranchSummaryTable';
import {
  ADMIN_DASHBOARD_REPORTS_ANALYTICS_PERIOD_LABEL_KEYS,
  ADMIN_DASHBOARD_REPORTS_ANALYTICS_RANGE_LABEL_KEYS,
} from '@/app/frontend_admin/admin_dashboard/dashboard_reports/constants/admin_dashboard_reports.constants';
import type { AdminDashboardReportsAnalyticsSecondaryInsightsSectionProps } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/types/AdminDashboardReportsComponentTypes';
import {
  adminDashboardReportsAnalyticsFormatCurrency,
  adminDashboardReportsAnalyticsFormatNumber,
  resolveAdminReportsChartPalette,
} from '@/app/frontend_admin/admin_dashboard/dashboard_reports/utils/AdminDashboardReportsFormatters';
import { formatAdminDashboardReportsMonthLabel } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/utils/AdminDashboardReportsDateUtils';
import type { ApexOptions } from 'apexcharts';
import { Activity, Building2, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useTheme } from 'next-themes';
import dynamic from 'next/dynamic';

/** Accessible translated loading surface for asynchronously loaded report charts. */
function AdminDashboardReportsAnalyticsChartLoadingState() {
  const t = useTranslations('ADMIN_REPORTS');
  return (
    <div className="flex h-64 items-center justify-center rounded-md bg-skeleton-base motion-safe:animate-pulse" role="status" aria-busy="true">
      <span className="sr-only">{t('CHART_LOADING')}</span>
    </div>
  );
}

const AdminDashboardReportsSecondaryInsightsApexChart = dynamic(() => import('react-apexcharts'), {
  ssr: false,
  loading: () => <AdminDashboardReportsAnalyticsChartLoadingState />,
});

/** Displays revenue trend chart, student growth chart, and responsive branch summary leaderboard. */
export default function AdminDashboardReportsAnalyticsSecondaryInsightsSection({
  data,
  range,
  locale,
  branches,
}: AdminDashboardReportsAnalyticsSecondaryInsightsSectionProps) {
  const t = useTranslations('ADMIN_REPORTS');
  const { resolvedTheme } = useTheme();
  const palette = resolveAdminReportsChartPalette(resolvedTheme);
  const selectedRangeLabel = t(ADMIN_DASHBOARD_REPORTS_ANALYTICS_RANGE_LABEL_KEYS[range]);
  const revenue = data.revenueTrend[range];
  const revenueOptions: ApexOptions = {
    chart: { type: 'line', toolbar: { show: false }, background: 'transparent', animations: { enabled: false } },
    colors: [palette.success],
    stroke: { curve: 'smooth', width: 3 },
    markers: { size: 5, strokeColors: palette.surfaceBg, strokeWidth: 2 },
    dataLabels: { enabled: false },
    xaxis: {
      categories: revenue.map((point) => {
        const localizedMonth = formatAdminDashboardReportsMonthLabel(point.month, locale);
        if (localizedMonth) return localizedMonth;
        const key = ADMIN_DASHBOARD_REPORTS_ANALYTICS_PERIOD_LABEL_KEYS[point.month as keyof typeof ADMIN_DASHBOARD_REPORTS_ANALYTICS_PERIOD_LABEL_KEYS];
        return key ? t(key) : point.month;
      }),
      labels: { style: { colors: palette.textSecondary } },
    },
    yaxis: { labels: { formatter: (value) => adminDashboardReportsAnalyticsFormatCurrency(Math.round(value), data.currencyCode, locale), style: { colors: palette.textSecondary } }, min: 0 },
    grid: { borderColor: palette.gridBorder },
    tooltip: { y: { formatter: (value) => adminDashboardReportsAnalyticsFormatCurrency(Math.round(value ?? 0), data.currencyCode, locale) }, theme: palette.isDark ? 'dark' : 'light' },
    noData: { text: t('CHART_REVENUE_NO_DATA'), style: { color: palette.textSecondary } },
  };
  const revenueSeries = [{ name: t('SERIES_REVENUE'), data: revenue.map((point) => point.revenueMinor) }];

  const growth = data.studentGrowth[range];
  const growthOptions: ApexOptions = {
    chart: { type: 'bar', toolbar: { show: false }, background: 'transparent', animations: { enabled: false } },
    colors: [palette.info, palette.danger],
    plotOptions: { bar: { horizontal: false, columnWidth: '55%', borderRadius: 4 } },
    dataLabels: { enabled: false },
    xaxis: {
      categories: growth.map((point) => {
        const localizedMonth = formatAdminDashboardReportsMonthLabel(point.month, locale);
        if (localizedMonth) return localizedMonth;
        const key = ADMIN_DASHBOARD_REPORTS_ANALYTICS_PERIOD_LABEL_KEYS[point.month as keyof typeof ADMIN_DASHBOARD_REPORTS_ANALYTICS_PERIOD_LABEL_KEYS];
        return key ? t(key) : point.month;
      }),
      labels: { style: { colors: palette.textSecondary } },
    },
    yaxis: { min: 0, labels: { formatter: (value) => adminDashboardReportsAnalyticsFormatNumber(Math.round(value), locale), style: { colors: palette.textSecondary } } },
    grid: { borderColor: palette.gridBorder },
    legend: { labels: { colors: palette.textSecondary } },
    tooltip: { y: { formatter: (value) => adminDashboardReportsAnalyticsFormatNumber(Math.round(value ?? 0), locale) }, theme: palette.isDark ? 'dark' : 'light' },
    noData: { text: t('CHART_STUDENT_GROWTH_NO_DATA'), style: { color: palette.textSecondary } },
  };
  const growthSeries = [
    { name: t('SERIES_JOINED'), data: growth.map((point) => point.joined) },
    { name: t('SERIES_EXITED'), data: growth.map((point) => point.exited) },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card min-w-0" aria-labelledby="admin-reports-revenue-trend-title">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-success-bg border border-success text-success-text">
              <Activity size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <h2 id="admin-reports-revenue-trend-title" className="text-base font-bold text-text-primary tracking-tight break-words">
              {t('REVENUE_TREND_TITLE', { range: selectedRangeLabel })}
            </h2>
          </div>
          <figure className="min-h-64" aria-labelledby="admin-reports-revenue-chart-caption">
            <AdminDashboardReportsSecondaryInsightsApexChart type="line" options={revenueOptions} series={revenueSeries} height={260} width="100%" />
            <figcaption id="admin-reports-revenue-chart-caption" className="sr-only">{t('REVENUE_CHART_CAPTION')}</figcaption>
          </figure>
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card min-w-0" aria-labelledby="admin-reports-student-growth-title">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-purple-bg border border-border text-purple-text">
              <Users size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <h2 id="admin-reports-student-growth-title" className="text-base font-bold text-text-primary tracking-tight break-words">
              {t('STUDENT_GROWTH_TITLE')}
            </h2>
          </div>
          <figure className="min-h-64" aria-labelledby="admin-reports-student-growth-chart-caption">
            <AdminDashboardReportsSecondaryInsightsApexChart type="bar" options={growthOptions} series={growthSeries} height={260} width="100%" />
            <figcaption id="admin-reports-student-growth-chart-caption" className="sr-only">{t('STUDENT_GROWTH_CHART_CAPTION')}</figcaption>
          </figure>
        </section>
      </div>

      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card min-w-0" aria-labelledby="admin-reports-branch-summary-title">
        <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-border">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary-subtle border border-border-focus text-primary-text">
              <Building2 size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <h2 id="admin-reports-branch-summary-title" className="text-base font-bold text-text-primary tracking-tight break-words">
              {t('BRANCH_SUMMARY_TITLE')}
            </h2>
          </div>
          <span className="text-xs font-semibold text-primary-text bg-primary-subtle border border-border-focus rounded-lg px-2.5 py-1 w-fit shrink-0">
            {t('LEADERBOARD_BADGE')}
          </span>
        </div>

        <AdminDashboardReportsBranchSummaryTable branches={branches} currencyCode={data.currencyCode} locale={locale} />
      </section>
    </div>
  );
}

export type { AdminDashboardReportsAnalyticsSecondaryInsightsSectionProps };
