// frontend/src/app/frontend_superadmin/superadmin_data/data_export_management/components/SuperadminDataExportManagementMain.tsx
'use client';

/**
 * @file SuperadminDataExportManagementMain.tsx
 * @description Main orchestrator for Tenant Data Export (Feature 4), Branch Data Export (Feature 5),
 * and Asynchronous Export Queue Management.
 */

import React from 'react';
import { useSuperadminDataExportManagement } from '@/app/frontend_superadmin/superadmin_data/data_export_management/hooks/useSuperadminDataExportManagement';
import { SuperadminDataExportManagementSkeleton } from '@/app/frontend_superadmin/superadmin_data/data_export_management/components/SuperadminDataExportManagementSkeleton';
import { SuperadminDataExportManagementTenantExportCard } from '@/app/frontend_superadmin/superadmin_data/data_export_management/components/SuperadminDataExportManagementTenantExportCard';
import { SuperadminDataExportManagementBranchExportCard } from '@/app/frontend_superadmin/superadmin_data/data_export_management/components/SuperadminDataExportManagementBranchExportCard';
import { SuperadminDataExportManagementJobQueueTable } from '@/app/frontend_superadmin/superadmin_data/data_export_management/components/SuperadminDataExportManagementJobQueueTable';
import { SuperadminDataExportManagementExportModal } from '@/app/frontend_superadmin/superadmin_data/data_export_management/components/SuperadminDataExportManagementExportModal';
import SuperadminDataExportManagementSectionBoundary from '@/app/frontend_superadmin/superadmin_data/data_export_management/components/SuperadminDataExportManagementSectionBoundary';
import { AlertCircle, CheckCircle2, Clock, FileArchive, HardDrive, RefreshCw, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { formatBytes } from '@/app/frontend_superadmin/superadmin_data/data_export_management/utils/superadmin_data_export_management_formatters';

export function SuperadminDataExportManagementMain() {
  const t = useTranslations('SUPERADMIN_DATA_EXPORT_MANAGEMENT');
  const {
    overview,
    overviewError,
    isRefreshing,
    refetchAll,
    jobs,
    isJobsPending,
    jobsError,
    tenants,
    isTenantsPending,
    branches,
    isBranchesPending,
    triggerExport,
    isTriggeringExport,
    cancelExport,
    downloadingJobId,
    handleDownloadExport,
    isExportModalOpen,
    preselectedScope,
    preselectedTenantId,
    preselectedBranchId,
    filterScope,
    filterStatus,
    openExportModal,
    closeExportModal,
    setFilterScope,
    setFilterStatus,
    resetFilters,
  } = useSuperadminDataExportManagement();

  if (isJobsPending || isTenantsPending || isBranchesPending) {
    return <SuperadminDataExportManagementSkeleton />;
  }

  if (jobsError) {
    return (
      <div className="p-4 rounded-xl bg-danger-bg border border-border text-danger-text flex flex-wrap items-center justify-between gap-3" role="alert">
        <div className="flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-danger-text shrink-0" aria-hidden="true" />
          <span className="text-xs font-medium">
            {t('error_load')}
          </span>
        </div>
        <button
          type="button"
          onClick={refetchAll}
          className="min-h-11 inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-on-danger bg-danger hover:opacity-90 rounded-lg motion-safe:transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          {t('retry')}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {overviewError ? (
        <div className="p-3 rounded-xl bg-danger-bg border border-danger text-danger-text flex flex-wrap items-center justify-between gap-2 text-xs" role="alert">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-danger-text shrink-0" aria-hidden="true" />
            <span>{t('error_load')}</span>
          </div>
          <button
            type="button"
            onClick={refetchAll}
            className="min-h-11 inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-on-danger bg-danger hover:opacity-90 rounded-lg cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            {t('retry')}
          </button>
        </div>
      ) : null}
      {/* 0. Overview Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-card rounded-2xl border border-border p-4 sm:p-5 shadow-card">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 flex-1 min-w-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-info-bg text-info-text border border-border">
              <Clock className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs text-text-secondary">{t('kpi_active_queue')}</p>
              <p className="text-sm font-bold text-text-primary tabular-nums">{overview?.activeJobsCount ?? 0}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-success-bg text-success-text border border-border">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs text-text-secondary">{t('kpi_ready_downloads')}</p>
              <p className="text-sm font-bold text-text-primary tabular-nums">{overview?.completedTodayCount ?? 0}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary-subtle text-primary-text border border-border">
              <HardDrive className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs text-text-secondary">{t('kpi_storage_used')}</p>
              <p className="text-sm font-bold text-text-primary tabular-nums">{formatBytes(overview?.totalStorageUsedBytes ?? 0)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-surface text-text-primary border border-border">
              <FileArchive className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs text-text-secondary">{t('kpi_total_exports')}</p>
              <p className="text-sm font-bold text-text-primary tabular-nums">{overview?.totalExportsGenerated ?? jobs.length}</p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={refetchAll}
          disabled={isRefreshing}
          className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-border bg-surface hover:bg-surface-hover text-text-primary motion-safe:transition-colors cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'motion-safe:animate-spin' : ''}`} aria-hidden="true" />
          <span>{isRefreshing ? t('refreshing') : t('refresh')}</span>
        </button>
      </div>

      {/* 1. Quick Export Cards: Tenant Export (Feature 4) & Branch Export (Feature 5) */}
      <SuperadminDataExportManagementSectionBoundary title={t('boundary_quick_controls')}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <SuperadminDataExportManagementTenantExportCard
            tenants={tenants}
            onInitiateExport={(tenantId) => openExportModal('TENANT', tenantId)}
          />
          <SuperadminDataExportManagementBranchExportCard
            tenants={tenants}
            branches={branches}
            onInitiateExport={(tenantId, branchId) =>
              openExportModal('BRANCH', tenantId, branchId)
            }
          />
        </div>
      </SuperadminDataExportManagementSectionBoundary>

      {/* 2. Export Job Queue & Download Center (filter bar always visible) */}
      <SuperadminDataExportManagementSectionBoundary title={t('boundary_queue')}>
        <SuperadminDataExportManagementJobQueueTable
          jobs={jobs}
          filterScope={filterScope}
          onFilterScopeChange={setFilterScope}
          filterStatus={filterStatus}
          onFilterStatusChange={setFilterStatus}
          hasActiveFilters={filterScope !== 'ALL' || filterStatus !== 'ALL'}
          onResetFilters={resetFilters}
          onCancelJob={cancelExport}
          downloadingJobId={downloadingJobId}
          onDownloadJob={(id, exportNumber, format, downloadFileName) => { void handleDownloadExport(id, exportNumber, format, downloadFileName); }}
        />
      </SuperadminDataExportManagementSectionBoundary>

      {/* 3. Export Configuration Dialog */}
      <SuperadminDataExportManagementExportModal
        isOpen={isExportModalOpen}
        onClose={closeExportModal}
        onSubmit={(data) => triggerExport(data)}
        isSubmitting={isTriggeringExport}
        tenants={tenants}
        branches={branches}
        initialScope={preselectedScope}
        initialTenantId={preselectedTenantId}
        initialBranchId={preselectedBranchId}
      />
    </div>
  );
}
