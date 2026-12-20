'use client';
// RESPONSIBILITY: Primary layout and composition orchestrator for Superadmin Security Reports.
// FLOW: useSuperadminAnalyticsSecurityReports -> SuperadminAnalyticsSecurityReportsMain -> Child presentation components.

import React from 'react';
import { ShieldAlert, RefreshCw, Download } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useSuperadminAnalyticsSecurityReports } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/hooks/useSuperadminAnalyticsSecurityReports';
import { SuperadminAnalyticsSecurityReportsKpiGrid } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/components/SuperadminAnalyticsSecurityReportsKpiGrid';
import { SuperadminAnalyticsSecurityReportsCharts } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/components/SuperadminAnalyticsSecurityReportsCharts';
import { SuperadminAnalyticsSecurityReportsFilterBar } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/components/SuperadminAnalyticsSecurityReportsFilterBar';
import { SuperadminAnalyticsSecurityReportsTable } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/components/SuperadminAnalyticsSecurityReportsTable';
import { SuperadminAnalyticsSecurityReportsExportModal } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/components/SuperadminAnalyticsSecurityReportsExportModal';
import { SuperadminAnalyticsSecurityReportsDetailModal } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/components/SuperadminAnalyticsSecurityReportsDetailModal';
import SuperadminAnalyticsSecurityReportsSectionBoundary from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/components/SuperadminAnalyticsSecurityReportsSectionBoundary';

export function SuperadminAnalyticsSecurityReportsMain() {
  const t = useTranslations('SUPERADMIN_ANALYTICS_SECURITY_REPORTS');
  const {
    filters,
    searchInput,
    handleSearchChange,
    updateFilter,
    handleSortChange,
    resetFilters,
    reportData,
    filteredRecords,
    isPending,
    isFetching,
    isError,
    refetch,
    exportReport,
    selectedRecord,
    setSelectedRecord,
    isExportModalOpen,
    setIsExportModalOpen,
  } = useSuperadminAnalyticsSecurityReports();

  return (
    <div
      className="space-y-6 w-full max-w-full min-w-0"
      data-testid="superadmin-analytics-security-reports-main"
    >
      {/* ── Top Header Toolbar ── */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-card border border-border p-5 sm:p-7 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-danger-bg border border-border text-danger-text text-xs font-semibold mb-2 shadow-card">
              <ShieldAlert size={13} aria-hidden="true" />
              <span>{t('BADGE')}</span>
            </div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-black text-text-primary tracking-tight">
              {t('TITLE')}
            </h1>
            <p className="text-xs sm:text-sm text-text-secondary max-w-2xl leading-relaxed">
              {t('SUBTITLE')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-center shrink-0">
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isPending || isFetching}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-input border border-border hover:border-border-focus hover:bg-surface-hover text-text-primary text-xs font-semibold motion-safe:transition-all shadow-card cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:active:scale-95"
              title={t('REFRESH_TITLE')}
            >
              <RefreshCw size={13} aria-hidden="true" className={isPending || isFetching ? 'motion-safe:animate-spin text-danger-text' : 'text-danger-text'} />
              <span>{t('REFRESH')}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsExportModalOpen(true)}
              data-testid="security-reports-open-export-btn"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-danger hover:opacity-90 text-on-danger motion-safe:transition-all cursor-pointer shadow-card motion-safe:active:scale-95"
            >
              <Download size={14} aria-hidden="true" />
              <span>{t('EXPORT_PRINT')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── Error Banner ── */}
      {isError && (
        <div className="p-4 rounded-2xl border border-border bg-danger-bg text-danger-text text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2" role="alert">
          <span>{t('LOAD_ERROR')}</span>
          <button
            type="button"
            onClick={() => refetch()}
            className="font-bold underline hover:no-underline cursor-pointer self-start sm:self-auto"
          >
            {t('RETRY_QUERY')}
          </button>
        </div>
      )}

      {/* ── 1. KPI Metric Summary Grid ── */}
      <SuperadminAnalyticsSecurityReportsSectionBoundary title={t('SECTION_KPI_ERROR')} retryLabel={t('RETRY_SECTION')}>
        <SuperadminAnalyticsSecurityReportsKpiGrid kpis={reportData?.kpis} />
      </SuperadminAnalyticsSecurityReportsSectionBoundary>

      {/* ── 2. Security Trends & Threat Vector Distribution ── */}
      <SuperadminAnalyticsSecurityReportsSectionBoundary title={t('SECTION_CHARTS_ERROR')} retryLabel={t('RETRY_SECTION')}>
        <SuperadminAnalyticsSecurityReportsCharts
          auditTrends={reportData?.auditTrends}
          threatDistribution={reportData?.kpis?.threatDistribution}
        />
      </SuperadminAnalyticsSecurityReportsSectionBoundary>

      {/* ── 3. Filter Bar (7 Controls + Search) ── */}
      <SuperadminAnalyticsSecurityReportsSectionBoundary title={t('SECTION_FILTERS_ERROR')} retryLabel={t('RETRY_SECTION')}>
        <SuperadminAnalyticsSecurityReportsFilterBar
          filters={filters}
          searchInput={searchInput}
          onSearchChange={handleSearchChange}
          onFilterChange={updateFilter}
          onResetFilters={resetFilters}
          filterOptions={reportData?.filterOptions}
        />
      </SuperadminAnalyticsSecurityReportsSectionBoundary>

      {/* ── 4. Detailed Security Events Table ── */}
      <SuperadminAnalyticsSecurityReportsSectionBoundary title={t('SECTION_TABLE_ERROR')} retryLabel={t('RETRY_SECTION')}>
        <SuperadminAnalyticsSecurityReportsTable
          records={filteredRecords}
          isLoading={isPending || isFetching}
          selectedRecord={selectedRecord}
          onSelectRecord={setSelectedRecord}
          onResetFilters={resetFilters}
          totalCount={reportData?.totalCount ?? filteredRecords.length}
          currentPage={filters.page}
          pageSize={filters.limit}
          onPageChange={(page) => updateFilter('page', page)}
          sortBy={filters.sortBy}
          sortOrder={filters.sortOrder}
          onSortChange={handleSortChange}
        />
      </SuperadminAnalyticsSecurityReportsSectionBoundary>

      {/* ── 5. Security Event Detail Modal (Full Forensic Payload & Telemetry) ── */}
      <SuperadminAnalyticsSecurityReportsDetailModal
        record={selectedRecord}
        onClose={() => setSelectedRecord(null)}
      />

      {/* ── 6. Export & Print Modal (Excel, PDF, CSV, Print, Download) ── */}
      <SuperadminAnalyticsSecurityReportsExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        records={filteredRecords}
        overviewData={reportData ?? undefined}
        onExportReport={exportReport}
      />
    </div>
  );
}
