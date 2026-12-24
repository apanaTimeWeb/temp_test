// frontend/src/app/frontend_superadmin/superadmin_data/data_import_migration/components/SuperadminDataImportMigrationMain.tsx
'use client';

/**
 * @file SuperadminDataImportMigrationMain.tsx
 * @description Main orchestrator for Migration Ingestion (Feature 9), Pre-flight Validation (Feature 10),
 * and Batch History & Instant Rollback (Feature 11).
 */

import React from 'react';
import { useSuperadminDataImportMigration } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/hooks/useSuperadminDataImportMigration';
import type { DuplicateStrategy, PreflightValidatePayload } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/types/superadmin_data_import_migration.types';
import { SuperadminDataImportMigrationSkeleton } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/components/SuperadminDataImportMigrationSkeleton';
import { SuperadminDataImportMigrationUploadWizard } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/components/SuperadminDataImportMigrationUploadWizard';
import { SuperadminDataImportMigrationValidationCard } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/components/SuperadminDataImportMigrationValidationCard';
import { SuperadminDataImportMigrationHistoryTable } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/components/SuperadminDataImportMigrationHistoryTable';
import SuperadminDataImportMigrationSectionBoundary from '@/app/frontend_superadmin/superadmin_data/data_import_migration/components/SuperadminDataImportMigrationSectionBoundary';
import { formatNumberWithCommas, formatTimestamp } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/utils/superadmin_data_import_migration_formatters';
import { AlertCircle, RotateCcw, RefreshCw, Download, Database, ShieldCheck, Layers, Clock } from 'lucide-react';
import { useTranslations } from 'next-intl';

export function SuperadminDataImportMigrationMain() {
  const t = useTranslations('SUPERADMIN_DATA_IMPORT_MIGRATION');
  const [lastPreflightContext, setLastPreflightContext] = React.useState<{
    tenantId: string;
    branchId: string;
    duplicateStrategy: DuplicateStrategy;
  } | null>(null);

  const {
    overview,
    overviewError,
    batches,
    isBatchesPending,
    batchesError,
    isFetching,
    refetchAll,
    libraries,
    isLibrariesPending,
    branches,
    isBranchesPending,
    activePreflightResult,
    runPreflight,
    isValidating,
    preflightError,
    commitImport,
    isCommitting,
    commitError,
    rollbackBatch,
    isRollingBack,
    rollbackError,
    downloadBatchErrors,
    downloadAllErrors,
    isDownloadingErrors,
    clearPreflight,
    filterStatus,
    filterTenant,
    setFilterStatus,
    setFilterTenant,
    resetFilters,
  } = useSuperadminDataImportMigration();

  const handleRunPreflight = (data: PreflightValidatePayload) => {
    setLastPreflightContext({ tenantId: data.tenantId, branchId: data.branchId, duplicateStrategy: data.duplicateStrategy });
    runPreflight(data);
  };

  if (isBatchesPending) {
    return <SuperadminDataImportMigrationSkeleton />;
  }

  if (batchesError) {
    return (
      <div
        role="alert"
        className="p-4 rounded-xl bg-danger-bg border border-border text-danger-text flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-danger-text shrink-0" aria-hidden="true" />
          <span className="text-xs font-medium">
            {t('error_load')}
          </span>
        </div>
        <button
          type="button"
          onClick={() => void refetchAll()}
          className="min-h-11 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-on-danger bg-danger hover:opacity-90 rounded-lg motion-safe:transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          {t('retry')}
        </button>
      </div>
    );
  }

  const mutationError = preflightError ?? commitError ?? rollbackError;

  return (
    <div className="space-y-6">
      {/* Header & Overview Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-text-primary">{t('title')}</h1>
          <p className="text-xs text-text-secondary">
            {t('subtitle')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadAllErrors()}
            disabled={isDownloadingErrors}
            className="min-h-11 inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-text-primary bg-surface hover:bg-surface-hover disabled:opacity-50 border border-border rounded-xl motion-safe:transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            {t('export_all_errors')}
          </button>
          <button
            type="button"
            onClick={() => void refetchAll()}
            disabled={isFetching}
            className="min-h-11 inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-text-primary bg-surface hover:bg-surface-hover disabled:opacity-50 border border-border rounded-xl motion-safe:transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'motion-safe:animate-spin' : ''}`} aria-hidden="true" />
            {t('refresh')}
          </button>
        </div>
      </div>

      {/* Overview Metrics */}
      {overviewError ? (
        <div role="alert" className="p-3 rounded-xl bg-danger-bg border border-danger text-danger-text flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-danger-text shrink-0" aria-hidden="true" />
            <span>{t('error_load')}</span>
          </div>
          <button
            type="button"
            onClick={() => void refetchAll()}
            className="min-h-11 inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-on-danger bg-danger hover:opacity-90 rounded-lg cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            {t('retry')}
          </button>
        </div>
      ) : null}
      {overview && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-2xl bg-card border border-border shadow-card">
            <div className="flex items-center justify-between text-xs text-text-secondary">
              <span>{t('kpi_total_batches')}</span>
              <Layers className="w-4 h-4 text-warning-text" aria-hidden="true" />
            </div>
            <p className="text-xl font-bold text-text-primary mt-1 font-mono tabular-nums">
              {formatNumberWithCommas(overview.totalBatchesRun)}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-card border border-border shadow-card">
            <div className="flex items-center justify-between text-xs text-text-secondary">
              <span>{t('kpi_records_ingested')}</span>
              <Database className="w-4 h-4 text-success-text" aria-hidden="true" />
            </div>
            <p className="text-xl font-bold text-text-primary mt-1 font-mono tabular-nums">
              {formatNumberWithCommas(overview.totalRecordsIngested)}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-card border border-border shadow-card">
            <div className="flex items-center justify-between text-xs text-text-secondary">
              <span>{t('kpi_rollback_snapshots')}</span>
              <ShieldCheck className="w-4 h-4 text-info-text" aria-hidden="true" />
            </div>
            <p className="text-xl font-bold text-text-primary mt-1 font-mono tabular-nums">
              {formatNumberWithCommas(overview.activeRollbackSnapshotsCount)}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-card border border-border shadow-card">
            <div className="flex items-center justify-between text-xs text-text-secondary">
              <span>{t('kpi_last_migration')}</span>
              <Clock className="w-4 h-4 text-text-secondary" aria-hidden="true" />
            </div>
            <p className="text-xs font-semibold text-text-primary mt-2">
              {formatTimestamp(overview.lastMigrationAt)}
            </p>
          </div>
        </div>
      )}

      {mutationError && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-danger-bg border border-border text-danger-text flex items-center gap-2.5 text-xs font-medium"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t('error_mutation')}</span>
        </div>
      )}

      {/* 1. Migration Ingestion Wizard (Feature 9) */}
      <SuperadminDataImportMigrationSectionBoundary title={t('boundary_wizard')}>
        <SuperadminDataImportMigrationUploadWizard
          onRunPreflight={handleRunPreflight}
          isValidating={isValidating}
          libraries={libraries}
          branches={branches}
          isLibrariesPending={isLibrariesPending}
          isBranchesPending={isBranchesPending}
        />
      </SuperadminDataImportMigrationSectionBoundary>

      {/* 2. Pre-flight Dry-Run & Duplicate Validation Card (Feature 10) */}
      {activePreflightResult && (
        <SuperadminDataImportMigrationSectionBoundary title={t('boundary_preflight')}>
          <SuperadminDataImportMigrationValidationCard
            result={activePreflightResult}
            onCommit={(takeRollbackSnapshot) =>
              commitImport({
                preflightId: activePreflightResult.preflightId,
                tenantId: lastPreflightContext?.tenantId ?? '',
                branchId: lastPreflightContext?.branchId,
                entityType: activePreflightResult.entityType,
                duplicateStrategy: lastPreflightContext?.duplicateStrategy ?? 'SKIP',
                takeRollbackSnapshot,
              })
            }
            onDismiss={clearPreflight}
            isCommitting={isCommitting}
          />
        </SuperadminDataImportMigrationSectionBoundary>
      )}

      {/* 3. Migration Batch Tracking & Rollback Center (filter bar always visible) */}
      <SuperadminDataImportMigrationSectionBoundary title={t('boundary_history')}>
        <SuperadminDataImportMigrationHistoryTable
          batches={batches}
          libraries={libraries}
          filterStatus={filterStatus}
          filterTenant={filterTenant}
          hasActiveFilters={filterStatus !== 'ALL' || filterTenant !== 'ALL'}
          onResetFilters={resetFilters}
          onFilterStatusChange={setFilterStatus}
          onFilterTenantChange={setFilterTenant}
          onRollbackBatch={rollbackBatch}
          onDownloadErrors={(batch) => downloadBatchErrors({ batchId: batch.id, batchNumber: batch.batchNumber })}
          isRollingBack={isRollingBack}
          isDownloadingErrors={isDownloadingErrors}
        />
      </SuperadminDataImportMigrationSectionBoundary>
    </div>
  );
}
