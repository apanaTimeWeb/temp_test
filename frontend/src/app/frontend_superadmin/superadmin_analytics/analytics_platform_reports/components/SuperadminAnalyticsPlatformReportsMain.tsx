'use client';
// RESPONSIBILITY: Primary layout and composition orchestrator for Superadmin Platform Reports.
// FLOW: useSuperadminAnalyticsPlatformReports -> SuperadminAnalyticsPlatformReportsMain -> Child presentation components.

import React, { useEffect, useRef } from 'react';
import { Building2, Download, RefreshCw, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { StatusCodes } from 'http-status-codes';
import { displayValue } from '@/lib/display_value';
import { useSuperadminAnalyticsPlatformReports } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/hooks/useSuperadminAnalyticsPlatformReports';
import {
  PLATFORM_PAYMENT_STATUS_COLORS,
  PLATFORM_STATUS_COLORS,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/constants/SuperadminAnalyticsPlatformReportsConstants';
import { attachModalFocusTrap } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/utils/SuperadminAnalyticsPlatformReportsFocus';
import { SuperadminAnalyticsPlatformReportsKpiGrid } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/components/SuperadminAnalyticsPlatformReportsKpiGrid';
import { SuperadminAnalyticsPlatformReportsCharts } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/components/SuperadminAnalyticsPlatformReportsCharts';
import { SuperadminAnalyticsPlatformReportsFilterBar } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/components/SuperadminAnalyticsPlatformReportsFilterBar';
import { SuperadminAnalyticsPlatformReportsTable } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/components/SuperadminAnalyticsPlatformReportsTable';
import { SuperadminAnalyticsPlatformReportsExportModal } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/components/SuperadminAnalyticsPlatformReportsExportModal';
import SuperadminAnalyticsPlatformReportsSectionBoundary from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/components/SuperadminAnalyticsPlatformReportsSectionBoundary';
import { ModalPortal } from '@/components/ui/ModalPortal';

function resolveLoadErrorMessage(error: unknown, t: (k: string) => string): string {
  const status = typeof error === 'object' && error !== null && 'statusCode' in error
    ? Number((error as { statusCode?: unknown }).statusCode)
    : undefined;
  if (status === StatusCodes.UNAUTHORIZED) return t('LOAD_ERROR_401');
  if (status === StatusCodes.FORBIDDEN) return t('LOAD_ERROR_403');
  if (status === StatusCodes.NOT_FOUND) return t('LOAD_ERROR_404');
  if (status === StatusCodes.GATEWAY_TIMEOUT || status === StatusCodes.REQUEST_TIMEOUT) return t('LOAD_ERROR_TIMEOUT');
  return t('LOAD_ERROR');
}

export function SuperadminAnalyticsPlatformReportsMain() {
  const t = useTranslations('SUPERADMIN_ANALYTICS_PLATFORM_REPORTS');
  const {
    filters, searchInput, handleSearchChange, updateFilter, handleSortChange, resetFilters,
    reportData, filteredRecords, isPending, isFetching, isError, error, refetch, exportReport,
    selectedRecord, setSelectedRecord, isExportModalOpen, setIsExportModalOpen,
  } = useSuperadminAnalyticsPlatformReports();

  const detailDialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!selectedRecord) return;
    return attachModalFocusTrap(detailDialogRef.current, () => setSelectedRecord(null));
  }, [selectedRecord, setSelectedRecord]);

  const statusKeyMap: Readonly<Record<string, string>> = {
    ACTIVE: 'STATUS_LABEL_ACTIVE',
    SUSPENDED: 'STATUS_LABEL_SUSPENDED',
    INACTIVE: 'STATUS_LABEL_INACTIVE',
    CHURNED: 'STATUS_LABEL_CHURNED',
  };
  const paymentKeyMap: Readonly<Record<string, string>> = {
    PAID: 'PAYMENT_LABEL_PAID',
    PENDING: 'PAYMENT_LABEL_PENDING',
    FAILED: 'PAYMENT_LABEL_FAILED',
    OVERDUE: 'PAYMENT_LABEL_OVERDUE',
  };
  const statusLabel = (s: string) => (statusKeyMap[s] ? t(statusKeyMap[s]) : s);
  const paymentLabel = (p: string) => (paymentKeyMap[p] ? t(paymentKeyMap[p]) : p);

  return (
    <div className="space-y-6 pb-12 w-full max-w-full min-w-0" data-testid="superadmin-platform-reports-main">
      {/* Page Header */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-7 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-info-bg border border-border text-info-text text-xs font-semibold mb-2">
              <Building2 size={13} aria-hidden="true" />
              <span>{t('BADGE')}</span>
            </div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-black text-text-primary tracking-tight">{t('TITLE')}</h1>
            <p className="text-xs sm:text-sm text-text-secondary max-w-2xl leading-relaxed">{t('SUBTITLE')}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-center shrink-0">
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isPending || isFetching}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2.5 rounded-xl bg-input border border-border hover:bg-surface-hover text-text-primary text-xs font-semibold motion-safe:transition-all shadow-card cursor-pointer disabled:opacity-50 motion-safe:active:scale-95"
              aria-label={t('REFRESH_ARIA')}
            >
              <RefreshCw size={13} aria-hidden="true" className={isPending || isFetching ? 'motion-safe:animate-spin text-primary-text' : 'text-primary-text'} />
              <span>{t('REFRESH')}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsExportModalOpen(true)}
              data-testid="platform-reports-open-export-btn"
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-bold bg-primary hover:bg-primary-hover text-on-primary motion-safe:transition-all cursor-pointer shadow-card motion-safe:active:scale-95"
            >
              <Download size={14} aria-hidden="true" />
              <span>{t('EXPORT_PRINT')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Status-Aware Error Banner */}
      {isError && (
        <div className="p-4 rounded-2xl border border-border bg-danger-bg text-danger-text text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2" role="alert">
          <span>{resolveLoadErrorMessage(error, t)}</span>
          <button
            type="button"
            onClick={() => refetch()}
            className="min-h-[44px] sm:min-h-0 px-2 font-bold underline hover:no-underline cursor-pointer self-start sm:self-auto"
          >
            {t('RETRY_QUERY')}
          </button>
        </div>
      )}

      {/* 1. KPI Cards */}
      <SuperadminAnalyticsPlatformReportsSectionBoundary title={t('SECTION_KPI_ERROR')} retryLabel={t('RETRY_SECTION')}>
        <SuperadminAnalyticsPlatformReportsKpiGrid kpis={reportData?.kpis} />
      </SuperadminAnalyticsPlatformReportsSectionBoundary>

      {/* 2. Growth & Status Distribution Charts */}
      <SuperadminAnalyticsPlatformReportsSectionBoundary title={t('SECTION_CHARTS_ERROR')} retryLabel={t('RETRY_SECTION')}>
        <SuperadminAnalyticsPlatformReportsCharts
          growthTimeline={reportData?.growthTimeline}
          statusDistribution={reportData?.statusDistribution}
        />
      </SuperadminAnalyticsPlatformReportsSectionBoundary>

      {/* 3. Filters & Search Bar */}
      <SuperadminAnalyticsPlatformReportsSectionBoundary title={t('SECTION_FILTERS_ERROR')} retryLabel={t('RETRY_SECTION')}>
        <SuperadminAnalyticsPlatformReportsFilterBar
          filters={filters}
          searchInput={searchInput}
          onSearchChange={handleSearchChange}
          onFilterChange={updateFilter}
          onResetFilters={resetFilters}
          onOpenExport={() => setIsExportModalOpen(true)}
          filterOptions={reportData?.filterOptions}
        />
      </SuperadminAnalyticsPlatformReportsSectionBoundary>

      {/* 4. Detailed Data Table */}
      <SuperadminAnalyticsPlatformReportsSectionBoundary title={t('SECTION_TABLE_ERROR')} retryLabel={t('RETRY_SECTION')}>
        <SuperadminAnalyticsPlatformReportsTable
          records={filteredRecords}
          isLoading={isPending || isFetching}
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
      </SuperadminAnalyticsPlatformReportsSectionBoundary>

      {/* 5. Export Modal */}
      <SuperadminAnalyticsPlatformReportsExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        records={filteredRecords}
        totalCount={reportData?.totalCount ?? filteredRecords.length}
        overviewData={reportData ?? undefined}
        onExportReport={exportReport}
      />

      {/* 6. Detail Inspection Modal */}
      {selectedRecord && (
        <ModalPortal><div
          className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="record-detail-title"
          onClick={() => setSelectedRecord(null)}
        >
          <div
            ref={detailDialogRef}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 rounded-2xl border border-border bg-overlay text-text-primary shadow-dialog space-y-4 motion-safe:animate-in motion-safe:fade-in-50 motion-safe:zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="min-w-0">
                <span className="text-xs font-bold font-mono text-info-text uppercase tracking-wider">
                  {displayValue(selectedRecord.libraryCode)}
                </span>
                <h2 id="record-detail-title" className="text-base font-bold text-text-primary truncate">
                  {displayValue(selectedRecord.libraryName)}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer motion-safe:transition-colors shrink-0"
                aria-label={t('DETAIL_CLOSE_ARIA')}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-input border border-border">
                <dt className="text-text-secondary text-xs">{t('DETAIL_BRANCHES')}</dt>
                <dd className="font-bold text-text-primary mt-0.5 tabular-nums">{t('DETAIL_ACTIVE_BRANCHES', { count: selectedRecord.branchCount })}</dd>
              </div>
              <div className="p-3 rounded-xl bg-input border border-border">
                <dt className="text-text-secondary text-xs">{t('DETAIL_LOCATION')}</dt>
                <dd className="font-bold text-text-primary mt-0.5">{displayValue(selectedRecord.city)}, {displayValue(selectedRecord.state)}</dd>
              </div>
              <div className="p-3 rounded-xl bg-input border border-border">
                <dt className="text-text-secondary text-xs">{t('DETAIL_ADMIN')}</dt>
                <dd className="font-bold text-text-primary mt-0.5">{displayValue(selectedRecord.adminName)}</dd>
                <dd className="text-xs text-text-secondary truncate font-mono">
                  {selectedRecord.adminEmail ? selectedRecord.adminEmail.replace(/^(.{2})(.*)(?=@)/, '$1***') : displayValue(null)}
                </dd>
              </div>
              <div className="p-3 rounded-xl bg-input border border-border">
                <dt className="text-text-secondary text-xs">{t('DETAIL_PLAN')}</dt>
                <dd className="font-bold text-info-text mt-0.5">{displayValue(selectedRecord.plan)}</dd>
              </div>
              <div className="p-3 rounded-xl bg-input border border-border">
                <dt className="text-text-secondary text-xs">{t('DETAIL_STATUS')}</dt>
                <dd className={`font-bold mt-0.5 ${(PLATFORM_STATUS_COLORS[selectedRecord.status] ?? { text: 'text-text-primary' }).text}`}>
                  {statusLabel(selectedRecord.status)}
                </dd>
              </div>
              <div className="p-3 rounded-xl bg-input border border-border">
                <dt className="text-text-secondary text-xs">{t('DETAIL_PAYMENT')}</dt>
                <dd className={`font-bold mt-0.5 ${(PLATFORM_PAYMENT_STATUS_COLORS[selectedRecord.paymentStatus] ?? { text: 'text-text-primary' }).text}`}>
                  {paymentLabel(selectedRecord.paymentStatus)}
                </dd>
              </div>
              <div className="sm:col-span-2 p-3 rounded-xl bg-input border border-border flex flex-col sm:flex-row justify-between gap-2">
                <div>
                  <dt className="text-text-secondary text-xs">{t('DETAIL_ONBOARDED')}</dt>
                  <dd className="font-semibold text-text-primary mt-0.5">{displayValue(selectedRecord.createdDate)}</dd>
                </div>
                <div className="sm:text-right">
                  <dt className="text-text-secondary text-xs">{t('DETAIL_LAST_ACTIVITY')}</dt>
                  <dd className="font-semibold text-text-primary mt-0.5">{displayValue(selectedRecord.lastActiveDate)}</dd>
                </div>
              </div>
            </dl>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold bg-input hover:bg-surface-hover text-text-primary border border-border motion-safe:transition-colors cursor-pointer"
              >
                {t('DETAIL_CLOSE')}
              </button>
            </div>
          </div>
        </div></ModalPortal>
      )}
    </div>
  );
}
