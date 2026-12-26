'use client';
// RESPONSIBILITY: Owns report-page composition, sanitized error handling, section error boundaries, CSV export, and print dispatch.
import AdminDashboardReportsAnalyticsPageHeaderSection from '@/app/frontend_admin/admin_dashboard/dashboard_reports/components/AdminDashboardReportsAnalyticsPageHeaderSection';
import AdminDashboardReportsAnalyticsPrimaryChartsGrid from '@/app/frontend_admin/admin_dashboard/dashboard_reports/components/AdminDashboardReportsAnalyticsPrimaryChartsGrid';
import AdminDashboardReportsAnalyticsSecondaryInsightsSection from '@/app/frontend_admin/admin_dashboard/dashboard_reports/components/AdminDashboardReportsAnalyticsSecondaryInsightsSection';
import { AdminDashboardReportsSectionErrorBoundary } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/components/AdminDashboardReportsSectionErrorBoundary';
import { ADMIN_DASHBOARD_REPORTS_SKELETON_SLOTS } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/constants/admin_dashboard_reports.constants';
import useAdminDashboardReportsAnalyticsViewState from '@/app/frontend_admin/admin_dashboard/dashboard_reports/hooks/useAdminDashboardReportsAnalyticsViewState';
import {
  buildAdminDashboardReportsFullCsv,
  buildAdminReportsRangeCsvFilename,
} from '@/app/frontend_admin/admin_dashboard/dashboard_reports/utils/AdminDashboardReportsCsvExport';
import { resolveAdminDashboardReportsErrorMessage } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/utils/resolveAdminDashboardReportsErrorMessage';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from '@/lib/toast';

/** Main client panel for Admin Reports & Analytics with safe CSV export and isolated section boundaries. */
export default function AdminDashboardReportsAnalyticsPanel() {
  const locale = useLocale();
  const t = useTranslations('ADMIN_REPORTS');
  const tOr = (key: string, fallback: string) =>
    typeof t.has === 'function' && t.has(key) ? t(key) : fallback;
  const { range, setRange, branch, setBranch, data, branchOptions, filteredBranches, isLoading, isError, error, refetch } =
    useAdminDashboardReportsAnalyticsViewState();

  const hasExportableData =
    data.kpis.length > 0 ||
    filteredBranches.length > 0 ||
    data.shiftOccupancy.length > 0 ||
    (data.incomeVsExpense[range]?.length ?? 0) > 0 ||
    (data.revenueTrend[range]?.length ?? 0) > 0 ||
    (data.studentGrowth[range]?.length ?? 0) > 0;
  const isExportDisabled = isLoading || isError || !hasExportableData;

  const downloadCsv = () => {
    if (isExportDisabled) return;
    let objectUrl: string | null = null;
    let anchor: HTMLAnchorElement | null = null;
    try {
      const csv = buildAdminDashboardReportsFullCsv(data, filteredBranches, range, locale, {
        colSection: tOr('CSV_COL_SECTION', 'Section'),
        colBranch: t('TABLE_BRANCH'),
        colMetric: tOr('CSV_COL_METRIC', 'Metric'),
        colValue: tOr('CSV_COL_VALUE', 'Value'),
        colUnit: tOr('CSV_COL_UNIT', 'Unit'),
        sectionKpi: t('KPI_SECTION_LABEL'),
        sectionShift: t('OCCUPANCY_TITLE'),
        sectionMonthly: t('INCOME_EXPENSE_TITLE'),
        sectionRevenueTrend: t('SERIES_REVENUE'),
        sectionStudentGrowth: t('STUDENT_GROWTH_TITLE'),
        sectionBranch: t('BRANCH_SUMMARY_TITLE'),
        sectionRefunds: t('SERIES_REFUNDS'),
        metricRevenue: t('TABLE_REVENUE'),
        metricExpenses: t('TABLE_EXPENSES'),
        metricNetProfit: t('TABLE_NET_PROFIT'),
        metricRefunds: t('SERIES_REFUNDS'),
        metricIncome: t('SERIES_INCOME'),
        metricStudents: t('TABLE_STUDENTS'),
        metricOccupancy: t('TABLE_OCCUPANCY'),
        metricJoined: t('SERIES_JOINED'),
        metricExited: t('SERIES_EXITED'),
        metricTotalRefunds: tOr('CSV_METRIC_TOTAL_REFUNDS', 'Processed Non-Deposit Refunds'),
        unitCount: tOr('CSV_UNIT_COUNT', 'count'),
        unitPercent: tOr('CSV_UNIT_PERCENT', 'percent'),
      });
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      objectUrl = URL.createObjectURL(blob);
      anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = buildAdminReportsRangeCsvFilename(range, branch);
      anchor.hidden = true;
      document.body.append(anchor);
      anchor.click();
      toast.success(t('CSV_EXPORTED', { count: filteredBranches.length }), { id: 'admin_dashboard-dashboard_reports-components-AdminDashboardReportsAnalyticsPanel-toast-35-1' });
    } catch {
      toast.error(t('CSV_EXPORT_FAILED'), { id: 'admin_dashboard-dashboard_reports-components-AdminDashboardReportsAnalyticsPanel-toast-37-2' });
    } finally {
      anchor?.remove();
      if (objectUrl) {
        const urlToRevoke = objectUrl;
        window.setTimeout(() => URL.revokeObjectURL(urlToRevoke), 1000);
      }
    }
  };

  const handlePrint = () => {
    if (typeof window !== 'undefined') window.print();
  };

  return (
    <div className="space-y-6 pb-10 min-w-0">
      <AdminDashboardReportsAnalyticsPageHeaderSection
        range={range}
        onRangeChange={setRange}
        branch={branch}
        branchOptions={branchOptions}
        onBranchChange={setBranch}
        onPrint={handlePrint}
        onExportCsv={downloadCsv}
        isExportDisabled={isExportDisabled}
      />
      {isError ? (
        <div role="alert" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-sm text-danger-text">
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertCircle size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" />
            <span className="break-words">{resolveAdminDashboardReportsErrorMessage(error, t, 'LOAD_FAILED')}</span>
          </div>
          <button
            type="button"
            onClick={() => void refetch()}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-danger bg-card px-3.5 py-2 text-xs font-bold text-danger-text hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer shrink-0"
          >
            <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('RETRY_BUTTON')}</span>
          </button>
        </div>
      ) : null}
      {isLoading ? (
        <div role="status" aria-busy="true" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <span className="sr-only">{t('LOADING_DASHBOARD')}</span>
          {ADMIN_DASHBOARD_REPORTS_SKELETON_SLOTS.map((slot) => (
            <div key={slot} className="min-h-36 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" aria-hidden="true" />
          ))}
        </div>
      ) : isError ? null : (
        <div id="admin-reports-range-panel" role="tabpanel" aria-labelledby={`admin-reports-range-tab-${range}`} tabIndex={0} className="space-y-6 outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded-xl">
          <AdminDashboardReportsSectionErrorBoundary sectionName="primary-charts">
            <AdminDashboardReportsAnalyticsPrimaryChartsGrid data={data} range={range} locale={locale} />
          </AdminDashboardReportsSectionErrorBoundary>
          <AdminDashboardReportsSectionErrorBoundary sectionName="secondary-insights">
            <AdminDashboardReportsAnalyticsSecondaryInsightsSection data={data} range={range} locale={locale} branches={filteredBranches} />
          </AdminDashboardReportsSectionErrorBoundary>
        </div>
      )}
    </div>
  );
}
