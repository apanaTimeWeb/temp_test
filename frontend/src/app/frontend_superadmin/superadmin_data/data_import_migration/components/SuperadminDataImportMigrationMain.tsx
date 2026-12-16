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
import { SuperadminDataImportMigrationEmptyState } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/components/SuperadminDataImportMigrationEmptyState';
import { formatNumberWithCommas, formatTimestamp } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/utils/superadmin_data_import_migration_formatters';
import { AlertCircle, RotateCcw, RefreshCw, Download, Database, ShieldCheck, Layers, Clock } from 'lucide-react';

export function SuperadminDataImportMigrationMain() {
  const [lastPreflightContext, setLastPreflightContext] = React.useState<{
    tenantId: string;
    duplicateStrategy: DuplicateStrategy;
  } | null>(null);

  const {
    overview,
    batches,
    isBatchesPending,
    batchesError,
    isFetching,
    refetchAll,
    libraries,
    isLibrariesPending,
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
    setLastPreflightContext({ tenantId: data.tenantId, duplicateStrategy: data.duplicateStrategy });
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
          <AlertCircle className="w-5 h-5 text-danger-text shrink-0" />
          <span className="text-xs font-medium">
            Failed to load migration batches: {batchesError.message}
          </span>
        </div>
        <button
          type="button"
          onClick={() => void refetchAll()}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-on-danger bg-danger hover:opacity-90 rounded-lg motion-safe:transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Retry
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
          <h1 className="text-lg font-bold text-text-primary">Data Import & Migration</h1>
          <p className="text-xs text-text-secondary">
            Dry-run pre-flight verification, schema ingestion, validation error exports, and snapshot rollback control.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadAllErrors()}
            disabled={isDownloadingErrors}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-text-primary bg-surface hover:bg-surface-hover disabled:opacity-50 border border-border rounded-xl motion-safe:transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export All Errors CSV
          </button>
          <button
            type="button"
            onClick={() => void refetchAll()}
            disabled={isFetching}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-text-primary bg-surface hover:bg-surface-hover disabled:opacity-50 border border-border rounded-xl motion-safe:transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Overview Metrics */}
      {overview && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-2xl bg-card border border-border shadow-card">
            <div className="flex items-center justify-between text-xs text-text-secondary">
              <span>Total Batches Run</span>
              <Layers className="w-4 h-4 text-warning-text" />
            </div>
            <p className="text-xl font-bold text-text-primary mt-1 font-mono">
              {formatNumberWithCommas(overview.totalBatchesRun)}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-card border border-border shadow-card">
            <div className="flex items-center justify-between text-xs text-text-secondary">
              <span>Records Ingested</span>
              <Database className="w-4 h-4 text-success-text" />
            </div>
            <p className="text-xl font-bold text-text-primary mt-1 font-mono">
              {formatNumberWithCommas(overview.totalRecordsIngested)}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-card border border-border shadow-card">
            <div className="flex items-center justify-between text-xs text-text-secondary">
              <span>Active Rollback Snapshots</span>
              <ShieldCheck className="w-4 h-4 text-info-text" />
            </div>
            <p className="text-xl font-bold text-text-primary mt-1 font-mono">
              {formatNumberWithCommas(overview.activeRollbackSnapshotsCount)}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-card border border-border shadow-card">
            <div className="flex items-center justify-between text-xs text-text-secondary">
              <span>Last Migration</span>
              <Clock className="w-4 h-4 text-text-secondary" />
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
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{mutationError.message}</span>
        </div>
      )}

      {/* 1. Migration Ingestion Wizard (Feature 9) */}
      <SuperadminDataImportMigrationUploadWizard
        onRunPreflight={handleRunPreflight}
        isValidating={isValidating}
        libraries={libraries}
        isLibrariesPending={isLibrariesPending}
      />

      {/* 2. Pre-flight Dry-Run & Duplicate Validation Card (Feature 10) */}
      {activePreflightResult && (
        <SuperadminDataImportMigrationValidationCard
          result={activePreflightResult}
          onCommit={(takeRollbackSnapshot) =>
            commitImport({
              preflightId: activePreflightResult.preflightId,
              tenantId: lastPreflightContext?.tenantId ?? '',
              entityType: activePreflightResult.entityType,
              duplicateStrategy: lastPreflightContext?.duplicateStrategy ?? 'SKIP',
              takeRollbackSnapshot,
            })
          }
          onDismiss={clearPreflight}
          isCommitting={isCommitting}
        />
      )}

      {/* 3. Migration Batch Tracking & Rollback Center (Feature 11) */}
      {batches.length === 0 ? (
        <SuperadminDataImportMigrationEmptyState onResetFilters={resetFilters} />
      ) : (
        <SuperadminDataImportMigrationHistoryTable
          batches={batches}
          libraries={libraries}
          filterStatus={filterStatus}
          filterTenant={filterTenant}
          onFilterStatusChange={setFilterStatus}
          onFilterTenantChange={setFilterTenant}
          onRollbackBatch={rollbackBatch}
          onDownloadErrors={(batch) => downloadBatchErrors({ batchId: batch.id, batchNumber: batch.batchNumber })}
          isRollingBack={isRollingBack}
          isDownloadingErrors={isDownloadingErrors}
        />
      )}
    </div>
  );
}
