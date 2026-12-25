'use client';
// RESPONSIBILITY: AdminAccountsFinancialReportsPage component owned by admin_accounting; responsibility folder: admin_accounting_components_views.

import { AdminAccountsFinancialReportsDashboard } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/components/AdminAccountsFinancialReportsDashboard';
import { useAdminAccountsFinancialReportsData } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/hooks/useAdminAccountsFinancialReportsData';
import type {
  AdminAccountingFinancialReportPeriod,
} from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/types/AdminAccountsFinancialReportsTypes';
import { downloadFinancialReportPdf } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/utils/AdminAccountsFinancialReportsPdfBuilder';
import { printFinancialReport } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/utils/AdminAccountsFinancialReportsPrintHtml';
import {
  exportFinancialReportCsv,
  exportFinancialReportExcel,
} from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/utils/AdminAccountsFinancialReportsSpreadsheet';
import { AlertTriangle, BarChart3, Calendar, Download, FileSpreadsheet, Printer, RefreshCw } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo, useState } from 'react';
import { toast } from '@/lib/toast';

const VALID_PERIODS = new Set<AdminAccountingFinancialReportPeriod>(['monthly', 'quarterly', 'yearly', 'custom']);

export function AdminAccountsFinancialReportsPage() {
  const locale = useLocale();
  const t = useTranslations('ADMIN_ACCOUNTING.FINANCIAL_REPORTS');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const rawPeriod = searchParams.get('period') as AdminAccountingFinancialReportPeriod | null;
  const initialPeriod: AdminAccountingFinancialReportPeriod = rawPeriod && VALID_PERIODS.has(rawPeriod) ? rawPeriod : 'monthly';
  const [period, setPeriod] = useState<AdminAccountingFinancialReportPeriod>(initialPeriod);
  const [customStartDate, setCustomStartDate] = useState(searchParams.get('from') ?? '');
  const [customEndDate, setCustomEndDate] = useState(searchParams.get('to') ?? '');

  const syncUrl = useCallback(
    (nextPeriod: AdminAccountingFinancialReportPeriod, nextStart: string, nextEnd: string) => {
      const next = new URLSearchParams(searchParams.toString());
      if (nextPeriod !== 'monthly') next.set('period', nextPeriod); else next.delete('period');
      if (nextPeriod === 'custom' && nextStart) next.set('from', nextStart); else next.delete('from');
      if (nextPeriod === 'custom' && nextEnd) next.set('to', nextEnd); else next.delete('to');
      const nextStr = next.toString();
      if (nextStr !== searchParams.toString()) {
        router.replace(nextStr ? `${pathname}?${nextStr}` : pathname, { scroll: false });
      }
    },
    [pathname, router, searchParams],
  );
  const handlePeriodChange = (nextPeriod: AdminAccountingFinancialReportPeriod) => {
    setPeriod(nextPeriod);
    syncUrl(nextPeriod, customStartDate, customEndDate);
  };
  const handleStartChange = (val: string) => { setCustomStartDate(val); syncUrl(period, val, customEndDate); };
  const handleEndChange = (val: string) => { setCustomEndDate(val); syncUrl(period, customStartDate, val); };
  const handleClearDates = () => { setCustomStartDate(''); setCustomEndDate(''); syncUrl(period, '', ''); };

  const { isLoading, isError, isInvalidCustomRange, errorMessage, refetch, rows, sourceMonthly, sourceCategories, summary } =
    useAdminAccountsFinancialReportsData(period, customStartDate, customEndDate);

  const totalIncomeMinor = summary?.totalIncomeMinor ?? rows.reduce((sum, row) => sum + row.incomeMinor, 0);
  const totalExpenseMinor = summary?.totalExpenseMinor ?? rows.reduce((sum, row) => sum + row.expenseMinor, 0);
  const totalRefundsMinor = summary?.totalRefundsMinor ?? 0;
  const exportDisabled = isLoading || isError || isInvalidCustomRange || rows.length === 0;

  const exportSpec = useMemo(() => ({
    period,
    rows,
    categories: sourceCategories,
    totalIncomeMinor,
    totalExpenseMinor,
    totalRefundsMinor,
    customStartDate,
    customEndDate,
    currency: summary?.currency ?? 'INR',
    locale,
  }), [period, rows, sourceCategories, totalIncomeMinor, totalExpenseMinor, totalRefundsMinor, customStartDate, customEndDate, summary?.currency, locale]);

  const handleExportCsv = () => {
    exportFinancialReportCsv(exportSpec);
    toast.success(t('TOAST_CSV'), { id: 'fin-report-csv' });
  };

  const handleExportExcel = () => {
    exportFinancialReportExcel(exportSpec);
    toast.success(typeof t.has === 'function' && t.has('TOAST_EXCEL_CSV') ? t('TOAST_EXCEL_CSV') : 'Downloaded Financial Statement as Excel-compatible CSV', { id: 'fin-report-excel' });
  };

  const handleExportPdf = () => {
    downloadFinancialReportPdf(exportSpec);
    toast.success(t('TOAST_PDF'), { id: 'fin-report-pdf' });
  };

  const handlePrint = () => {
    printFinancialReport(exportSpec);
    toast.info(t('TOAST_PRINT'), { id: 'fin-report-print' });
  };

  return (
    <div className="space-y-6">
      {isError && (
        <div
          id={isInvalidCustomRange ? 'custom-report-range-error' : undefined}
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-xs text-danger-text"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMessage || t('LOAD_FAILED')}</span>
          </div>
          {!isInvalidCustomRange && (
            <button
              type="button"
              onClick={() => void refetch()}
              className="inline-flex min-h-11 items-center gap-1.5 self-start sm:self-auto rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-colors cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('RETRY')}</span>
            </button>
          )}
        </div>
      )}

      {isLoading && sourceMonthly.length === 0 && (
        <div role="status" aria-label={t('LOADING_ARIA')} className="h-24 w-full rounded-xl border border-border bg-card motion-safe:animate-pulse" />
      )}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-2">
          <div className="inline-flex items-center gap-2 self-start rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-text-secondary">
            <BarChart3 className="h-3.5 w-3.5 text-primary-text" aria-hidden="true" />
            <span>{t('EXECUTIVE_AUDIT')}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">{t('TITLE')}</h1>
          <p className="text-sm text-text-secondary">{t('SUBTITLE')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-card p-1 shadow-card">
              <button
                type="button"
                disabled={exportDisabled}
                onClick={handlePrint}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                title={t('PRINT_TITLE')}
              >
                <Printer className="h-3.5 w-3.5 text-text-secondary" aria-hidden="true" />
                <span>{t('PRINT_LABEL')}</span>
              </button>
              <button
                type="button"
                disabled={exportDisabled}
                onClick={handleExportCsv}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                title={t('CSV_TITLE')}
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-success-text" aria-hidden="true" />
                <span>{t('CSV_LABEL')}</span>
              </button>
              <button
                type="button"
                disabled={exportDisabled}
                onClick={handleExportExcel}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                title={typeof t.has === 'function' && t.has('EXCEL_CSV_TITLE') ? t('EXCEL_CSV_TITLE') : 'Export P&L Report as Excel-compatible CSV'}
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-success-text" aria-hidden="true" />
                <span>{t('EXCEL_LABEL')}</span>
              </button>
              <button
                type="button"
                disabled={exportDisabled}
                onClick={handleExportPdf}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                title={t('PDF_TITLE')}
              >
                <Download className="h-3.5 w-3.5 text-danger-text" aria-hidden="true" />
                <span>{t('PDF_LABEL')}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2" aria-label={t('REPORT_PERIOD')}>
              {(['monthly', 'quarterly', 'yearly', 'custom'] as const).map((nextPeriod) => (
                <button
                  type="button"
                  aria-pressed={period === nextPeriod}
                  key={nextPeriod}
                  onClick={() => handlePeriodChange(nextPeriod)}
                  className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs sm:text-sm font-semibold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                    period === nextPeriod
                      ? 'border-primary bg-primary text-on-primary shadow-card'
                      : 'border-border bg-card text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                  }`}
                >
                  {nextPeriod === 'custom' && <Calendar className="h-3.5 w-3.5" aria-hidden="true" />}
                  {t(`PERIOD_${nextPeriod.toUpperCase()}`)}
                </button>
              ))}
            </div>
          </div>
      </div>

      {period === 'custom' && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-3 shadow-card">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-text-secondary">
            <Calendar className="h-4 w-4 text-primary-text" aria-hidden="true" />
            <span>{t('CUSTOM_DATE_RANGE')}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="custom-report-start" className="sr-only">{t('START_DATE_SR')}</label>
            <input
              id="custom-report-start"
              type="date"
              aria-label={t('START_DATE_ARIA')}
              aria-invalid={isInvalidCustomRange ? 'true' : 'false'}
              aria-describedby={isInvalidCustomRange ? 'custom-report-range-error' : undefined}
              value={customStartDate}
              onChange={(e) => handleStartChange(e.target.value)}
              className={`rounded-lg border bg-input px-3 py-1.5 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus min-h-11 ${
                isInvalidCustomRange ? 'border-danger' : 'border-border'
              }`}
            />
            <span className="text-xs text-text-secondary">{t('RANGE_TO')}</span>
            <label htmlFor="custom-report-end" className="sr-only">{t('END_DATE_SR')}</label>
            <input
              id="custom-report-end"
              type="date"
              aria-label={t('END_DATE_ARIA')}
              aria-invalid={isInvalidCustomRange ? 'true' : 'false'}
              aria-describedby={isInvalidCustomRange ? 'custom-report-range-error' : undefined}
              value={customEndDate}
              onChange={(e) => handleEndChange(e.target.value)}
              className={`rounded-lg border bg-input px-3 py-1.5 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus min-h-11 ${
                isInvalidCustomRange ? 'border-danger' : 'border-border'
              }`}
            />
          </div>
          {(customStartDate || customEndDate) && (
            <button
              type="button"
              onClick={handleClearDates}
              className="min-h-11 rounded-lg border border-border px-3 py-1.5 text-xs text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              {t('CLEAR')}
            </button>
          )}
        </div>
      )}

      <AdminAccountsFinancialReportsDashboard
        period={period}
        customStartDate={customStartDate}
        customEndDate={customEndDate}
        monthlyRows={sourceMonthly}
        categories={sourceCategories}
        summary={summary}
      />
    </div>
  );
}
export default AdminAccountsFinancialReportsPage;
