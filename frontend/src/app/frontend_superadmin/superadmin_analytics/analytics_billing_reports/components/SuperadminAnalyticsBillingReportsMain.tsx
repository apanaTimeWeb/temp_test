'use client';
// RESPONSIBILITY: Primary layout and composition orchestrator for Superadmin Billing Reports.
// FLOW: useSuperadminAnalyticsBillingReports -> SuperadminAnalyticsBillingReportsMain -> Child presentation components.

import React from 'react';
import { Receipt, RefreshCw, Download } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { StatusCodes } from 'http-status-codes';
import { ApiResponseError } from '@/lib/api';
import { useSuperadminAnalyticsBillingReports } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/hooks/useSuperadminAnalyticsBillingReports';
import { SuperadminAnalyticsBillingReportsKpiGrid } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/components/SuperadminAnalyticsBillingReportsKpiGrid';
import { SuperadminAnalyticsBillingReportsCharts } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/components/SuperadminAnalyticsBillingReportsCharts';
import { SuperadminAnalyticsBillingReportsFilterBar } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/components/SuperadminAnalyticsBillingReportsFilterBar';
import { SuperadminAnalyticsBillingReportsTable } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/components/SuperadminAnalyticsBillingReportsTable';
import { SuperadminAnalyticsBillingReportsExportModal } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/components/SuperadminAnalyticsBillingReportsExportModal';
import { SuperadminAnalyticsBillingReportsDetailModal } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/components/SuperadminAnalyticsBillingReportsDetailModal';
import SuperadminAnalyticsBillingReportsSectionBoundary from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/components/SuperadminAnalyticsBillingReportsSectionBoundary';

export function SuperadminAnalyticsBillingReportsMain() {
  const t = useTranslations('SUPERADMIN_ANALYTICS_BILLING_REPORTS');
  const {
    filters,
    searchInput,
    handleSearchChange,
    updateFilter,
    handleSortChange,
    resetFilters,
    reportData,
    currency,
    filteredRecords,
    isPending,
    isFetching,
    isError,
    error,
    refetch,
    exportReport,
    selectedRecord,
    setSelectedRecord,
    isExportModalOpen,
    setIsExportModalOpen,
  } = useSuperadminAnalyticsBillingReports();

  const resolvedErrorText = (() => {
    if (!isError) return null;
    if (error instanceof ApiResponseError) {
      if (error.statusCode === StatusCodes.UNAUTHORIZED) return t('LOAD_ERROR_401');
      if (error.statusCode === StatusCodes.FORBIDDEN) return t('LOAD_ERROR_403');
      if (error.statusCode === StatusCodes.NOT_FOUND) return t('LOAD_ERROR_404');
      if (error.statusCode === StatusCodes.GATEWAY_TIMEOUT || error.statusCode === StatusCodes.REQUEST_TIMEOUT) {
        return t('LOAD_ERROR_TIMEOUT');
      }
    }
    return t('LOAD_ERROR');
  })();

  return (
    <div
      className="space-y-6 w-full max-w-full min-w-0"
      data-testid="superadmin-analytics-billing-reports-main"
    >
      {/* ── Top Header Toolbar ── */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-card border border-border p-5 sm:p-7 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-subtle border border-border text-primary-text text-xs font-semibold mb-2 shadow-card">
              <Receipt size={13} aria-hidden="true" />
              <span>{t('BADGE')}</span>
            </div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-black text-text-primary tracking-tight">
              {t('TITLE')}
            </h1>
            <p className="text-xs sm:text-sm text-text-secondary max-w-2xl leading-relaxed">
              {t('SUBTITLE')}
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-center shrink-0">
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isPending || isFetching}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-input border border-border hover:border-border-focus hover:bg-surface-hover text-text-primary text-xs font-semibold motion-safe:transition-all shadow-card cursor-pointer disabled:opacity-50 motion-safe:active:scale-95"
              title={t('REFRESH_TITLE')}
            >
              <RefreshCw size={13} className={isPending || isFetching ? 'motion-safe:animate-spin text-primary-text' : 'text-primary-text'} aria-hidden="true" />
              <span>{t('REFRESH')}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsExportModalOpen(true)}
              data-testid="billing-reports-open-export-btn"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-primary hover:bg-primary-hover text-on-primary motion-safe:transition-all cursor-pointer shadow-card motion-safe:active:scale-95"
            >
              <Download size={14} aria-hidden="true" />
              <span>{t('EXPORT_PRINT')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── Error Banner ── */}
      {isError && (
        <div className="p-4 rounded-2xl border border-border bg-danger-bg text-danger-text text-xs flex items-center justify-between gap-3" role="alert" data-testid="billing-reports-error-banner">
          <span>{resolvedErrorText ?? t('LOAD_ERROR')}</span>
          <button
            type="button"
            onClick={() => refetch()}
            className="font-bold underline hover:no-underline cursor-pointer shrink-0 min-h-[44px] px-2"
          >
            {t('RETRY_QUERY')}
          </button>
        </div>
      )}

      {/* ── 1. KPI Metric Summary Grid ── */}
      <SuperadminAnalyticsBillingReportsSectionBoundary title={t('SECTION_KPI_ERROR')} retryLabel={t('RETRY_SECTION')}>
        <SuperadminAnalyticsBillingReportsKpiGrid kpis={reportData?.kpis} currency={currency} />
      </SuperadminAnalyticsBillingReportsSectionBoundary>

      {/* ── 2. Revenue Trend & Plan-Wise Breakdown Charts ── */}
      <SuperadminAnalyticsBillingReportsSectionBoundary title={t('SECTION_CHARTS_ERROR')} retryLabel={t('RETRY_SECTION')}>
        <SuperadminAnalyticsBillingReportsCharts
          revenueTrend={reportData?.revenueTrend}
          planWiseIncome={reportData?.kpis?.planWiseIncome}
          currency={currency}
        />
      </SuperadminAnalyticsBillingReportsSectionBoundary>

      {/* ── 3. Filter Bar (Date Range, Library, Branch, Plan, Status, Admin, Payment Status) ── */}
      <SuperadminAnalyticsBillingReportsSectionBoundary title={t('SECTION_FILTERS_ERROR')} retryLabel={t('RETRY_SECTION')}>
        <SuperadminAnalyticsBillingReportsFilterBar
          filters={filters}
          searchInput={searchInput}
          onSearchChange={handleSearchChange}
          onFilterChange={updateFilter}
          onResetFilters={resetFilters}
          filterOptions={reportData?.filterOptions}
        />
      </SuperadminAnalyticsBillingReportsSectionBoundary>

      {/* ── 4. Detailed Financial Invoices Table ── */}
      <SuperadminAnalyticsBillingReportsSectionBoundary title={t('SECTION_TABLE_ERROR')} retryLabel={t('RETRY_SECTION')}>
        <SuperadminAnalyticsBillingReportsTable
          records={filteredRecords}
          currency={currency}
          isLoading={isPending || isFetching}
          selectedRecord={selectedRecord}
          onSelectRecord={setSelectedRecord}
          onResetFilters={resetFilters}
          totalCount={reportData?.totalCount ?? filteredRecords.length}
          currentPage={filters.page}
          pageSize={filters.limit}
          onPageChange={(page: number) => updateFilter('page', page)}
          sortBy={filters.sortBy}
          sortOrder={filters.sortOrder}
          onSortChange={handleSortChange}
        />
      </SuperadminAnalyticsBillingReportsSectionBoundary>

      {/* ── 5. Record Detail Modal (Full Transaction & Accounting Details) ── */}
      <SuperadminAnalyticsBillingReportsDetailModal
        record={selectedRecord}
        currency={currency}
        onClose={() => setSelectedRecord(null)}
      />

      {/* ── 6. Export & Print Modal (Excel, PDF, CSV, Print, Download) ── */}
      <SuperadminAnalyticsBillingReportsExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        records={filteredRecords}
        totalCount={reportData?.totalCount ?? filteredRecords.length}
        currency={currency}
        overviewData={reportData ?? undefined}
        onExportReport={exportReport}
      />
    </div>
  );
}
