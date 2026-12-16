'use client';
// RESPONSIBILITY: Primary layout and composition orchestrator for Superadmin Platform Reports.
// FLOW: useSuperadminAnalyticsPlatformReports -> SuperadminAnalyticsPlatformReportsMain -> Child presentation components.

import React from 'react';
import { Building2, Download, RefreshCw, X } from 'lucide-react';
import { useSuperadminAnalyticsPlatformReports } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/hooks/useSuperadminAnalyticsPlatformReports';
import { SuperadminAnalyticsPlatformReportsKpiGrid } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/components/SuperadminAnalyticsPlatformReportsKpiGrid';
import { SuperadminAnalyticsPlatformReportsCharts } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/components/SuperadminAnalyticsPlatformReportsCharts';
import { SuperadminAnalyticsPlatformReportsFilterBar } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/components/SuperadminAnalyticsPlatformReportsFilterBar';
import { SuperadminAnalyticsPlatformReportsTable } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/components/SuperadminAnalyticsPlatformReportsTable';
import { SuperadminAnalyticsPlatformReportsExportModal } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/components/SuperadminAnalyticsPlatformReportsExportModal';

export function SuperadminAnalyticsPlatformReportsMain() {
  const {
    filters,
    searchInput,
    handleSearchChange,
    updateFilter,
    resetFilters,
    reportData,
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
  } = useSuperadminAnalyticsPlatformReports();

  return (
    <div className="space-y-6 pb-12 w-full max-w-full min-w-0" data-testid="superadmin-platform-reports-main">
      {/* ── Page Header ── */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-7 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-info-bg border border-border text-info-text text-xs font-semibold mb-2">
              <Building2 size={13} aria-hidden="true" />
              <span>Multi-Tenant Platform Directory</span>
            </div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-black text-text-primary tracking-tight">
              Platform Reports & Growth Metrics
            </h1>
            <p className="text-xs sm:text-sm text-text-secondary max-w-2xl leading-relaxed">
              Aggregate intelligence on SaaS libraries, branch networks, active tenant accounts, and expansion velocity.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-center shrink-0">
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isPending || isFetching}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-input border border-border hover:bg-surface-hover text-text-primary text-xs font-semibold motion-safe:transition-all shadow-card cursor-pointer disabled:opacity-50 motion-safe:active:scale-95"
              aria-label="Refresh platform reports"
            >
              <RefreshCw size={13} className={isPending || isFetching ? 'motion-safe:animate-spin text-primary-text' : 'text-primary-text'} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => setIsExportModalOpen(true)}
              data-testid="platform-reports-open-export-btn"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-primary hover:bg-primary-hover text-on-primary motion-safe:transition-all cursor-pointer shadow-card motion-safe:active:scale-95"
            >
              <Download size={14} />
              <span>Export & Print</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── Error Banner ── */}
      {isError && (
        <div className="p-4 rounded-2xl border border-border bg-danger-bg text-danger-text text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2" role="alert">
          <span>Failed to load platform metrics: {error?.message || 'Server error'}</span>
          <button
            type="button"
            onClick={() => refetch()}
            className="font-bold underline hover:no-underline cursor-pointer self-start sm:self-auto"
          >
            Retry Query
          </button>
        </div>
      )}

      {/* ── 1. KPI Cards (6 Key Metrics) ── */}
      <SuperadminAnalyticsPlatformReportsKpiGrid kpis={reportData?.kpis} />

      {/* ── 2. Visual Growth & Status Distribution Charts ── */}
      <SuperadminAnalyticsPlatformReportsCharts
        growthTimeline={reportData?.growthTimeline}
        statusDistribution={reportData?.statusDistribution}
      />

      {/* ── 3. Filters & Search Bar ── */}
      <SuperadminAnalyticsPlatformReportsFilterBar
        filters={filters}
        searchInput={searchInput}
        onSearchChange={handleSearchChange}
        onFilterChange={updateFilter}
        onResetFilters={resetFilters}
        onOpenExport={() => setIsExportModalOpen(true)}
        filterOptions={reportData?.filterOptions}
      />

      {/* ── 4. Detailed Data Table ── */}
      <SuperadminAnalyticsPlatformReportsTable
        records={filteredRecords}
        isLoading={isPending || isFetching}
        onSelectRecord={setSelectedRecord}
        onResetFilters={resetFilters}
        totalCount={reportData?.totalCount ?? filteredRecords.length}
        currentPage={filters.page}
        pageSize={filters.limit}
        onPageChange={(page: number) => updateFilter('page', page)}
      />

      {/* ── 5. Export Modal (Excel, PDF, CSV, Print, Download) ── */}
      <SuperadminAnalyticsPlatformReportsExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        records={filteredRecords}
        overviewData={reportData ?? undefined}
        onExportReport={exportReport}
      />

      {/* ── 6. Detail Inspection Modal ── */}
      {selectedRecord && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="record-detail-title"
          onClick={() => setSelectedRecord(null)}
        >
          <div
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 rounded-2xl border border-border bg-card text-text-primary shadow-dialog space-y-4 motion-safe:animate-in motion-safe:fade-in-50 motion-safe:zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <span className="text-xs font-bold font-mono text-info-text uppercase tracking-wider">
                  {selectedRecord.libraryCode || '—'}
                </span>
                <h2 id="record-detail-title" className="text-base font-bold text-text-primary">
                  {selectedRecord.libraryName || '—'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer motion-safe:transition-colors"
                aria-label="Close details"
              >
                <X size={18} />
              </button>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-input border border-border">
                <dt className="text-text-secondary text-xs">Branches</dt>
                <dd className="font-bold text-text-primary mt-0.5">{selectedRecord.branchCount} Active Branches</dd>
              </div>
              <div className="p-3 rounded-xl bg-input border border-border">
                <dt className="text-text-secondary text-xs">Location</dt>
                <dd className="font-bold text-text-primary mt-0.5">{selectedRecord.city || '—'}, {selectedRecord.state || '—'}</dd>
              </div>
              <div className="p-3 rounded-xl bg-input border border-border">
                <dt className="text-text-secondary text-xs">Primary Admin</dt>
                <dd className="font-bold text-text-primary mt-0.5">{selectedRecord.adminName || '—'}</dd>
                <dd className="text-xs text-text-secondary truncate">{selectedRecord.adminEmail || '—'}</dd>
              </div>
              <div className="p-3 rounded-xl bg-input border border-border">
                <dt className="text-text-secondary text-xs">Subscription Plan</dt>
                <dd className="font-bold text-info-text mt-0.5">{selectedRecord.plan || '—'}</dd>
              </div>
              <div className="p-3 rounded-xl bg-input border border-border">
                <dt className="text-text-secondary text-xs">Account Status</dt>
                <dd className="font-bold text-success-text mt-0.5">{selectedRecord.status}</dd>
              </div>
              <div className="p-3 rounded-xl bg-input border border-border">
                <dt className="text-text-secondary text-xs">Payment Status</dt>
                <dd className="font-bold text-text-primary mt-0.5">{selectedRecord.paymentStatus}</dd>
              </div>
              <div className="sm:col-span-2 p-3 rounded-xl bg-input border border-border flex flex-col sm:flex-row justify-between gap-2">
                <div>
                  <dt className="text-text-secondary text-xs">Onboarded On</dt>
                  <dd className="font-semibold text-text-primary mt-0.5">{selectedRecord.createdDate || '—'}</dd>
                </div>
                <div className="sm:text-right">
                  <dt className="text-text-secondary text-xs">Last Activity</dt>
                  <dd className="font-semibold text-text-primary mt-0.5">{selectedRecord.lastActiveDate || '—'}</dd>
                </div>
              </div>
            </dl>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-input hover:bg-surface-hover text-text-primary border border-border motion-safe:transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
