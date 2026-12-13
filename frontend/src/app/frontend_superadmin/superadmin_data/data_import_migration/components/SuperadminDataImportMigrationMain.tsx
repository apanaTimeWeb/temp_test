// frontend/src/app/frontend_superadmin/superadmin_data/data_import_migration/components/SuperadminDataImportMigrationMain.tsx
'use client';

/**
 * @file SuperadminDataImportMigrationMain.tsx
 * @description Main orchestrator for Migration Ingestion (Feature 9), Pre-flight Validation (Feature 10),
 * and Batch History & Instant Rollback (Feature 11).
 */

import React from 'react';
import { useSuperadminDataImportMigration } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/hooks/useSuperadminDataImportMigration';
import { SuperadminDataImportMigrationSkeleton } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/components/SuperadminDataImportMigrationSkeleton';
import { SuperadminDataImportMigrationUploadWizard } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/components/SuperadminDataImportMigrationUploadWizard';
import { SuperadminDataImportMigrationValidationCard } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/components/SuperadminDataImportMigrationValidationCard';
import { SuperadminDataImportMigrationHistoryTable } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/components/SuperadminDataImportMigrationHistoryTable';
import { SuperadminDataImportMigrationEmptyState } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/components/SuperadminDataImportMigrationEmptyState';
import { AlertCircle, RotateCcw } from 'lucide-react';

export function SuperadminDataImportMigrationMain() {
  const {
    batches,
    isBatchesPending,
    batchesError,
    activePreflightResult,
    runPreflight,
    isValidating,
    commitImport,
    isCommitting,
    rollbackBatch,
    isRollingBack,
    clearPreflight,
    filterStatus,
    setFilterStatus,
    resetFilters,
  } = useSuperadminDataImportMigration();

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
          onClick={() => window.location.reload()}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-on-danger bg-danger hover:opacity-90 rounded-lg motion-safe:transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. Migration Ingestion Wizard (Feature 9) */}
      <SuperadminDataImportMigrationUploadWizard
        onRunPreflight={runPreflight}
        isValidating={isValidating}
      />

      {/* 2. Pre-flight Dry-Run & Duplicate Validation Card (Feature 10) */}
      {activePreflightResult && (
        <SuperadminDataImportMigrationValidationCard
          result={activePreflightResult}
          onCommit={(takeRollbackSnapshot) =>
            commitImport({
              preflightId: activePreflightResult.preflightId,
              tenantId: 'tnt-delhi-central',
              entityType: activePreflightResult.entityType,
              duplicateStrategy: 'SKIP',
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
          filterStatus={filterStatus}
          onFilterStatusChange={setFilterStatus}
          onRollbackBatch={rollbackBatch}
          isRollingBack={isRollingBack}
        />
      )}
    </div>
  );
}
