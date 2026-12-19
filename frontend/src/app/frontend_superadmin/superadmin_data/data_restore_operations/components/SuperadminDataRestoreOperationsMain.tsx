// frontend/src/app/frontend_superadmin/superadmin_data/data_restore_operations/components/SuperadminDataRestoreOperationsMain.tsx
'use client';

/**
 * @file SuperadminDataRestoreOperationsMain.tsx
 * @description Main orchestrator component for Backup History, Point-in-time Restore,
 * Snapshot Checksum Verification, and Regular Sandbox Restore Drills with Multi-Tenant Isolation Enforcement.
 */

import React from 'react';
import { toast } from 'sonner';
import { useSuperadminDataRestoreOperations } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/hooks/useSuperadminDataRestoreOperations';
import { SuperadminDataRestoreOperationsSkeleton } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/components/SuperadminDataRestoreOperationsSkeleton';
import { SuperadminDataRestoreOperationsTenantIsolationBanner } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/components/SuperadminDataRestoreOperationsTenantIsolationBanner';
import { SuperadminDataRestoreOperationsSandboxDrillCard } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/components/SuperadminDataRestoreOperationsSandboxDrillCard';
import { SuperadminDataRestoreOperationsSnapshotsTable } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/components/SuperadminDataRestoreOperationsSnapshotsTable';
import { SuperadminDataRestoreOperationsRestoreModal } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/components/SuperadminDataRestoreOperationsRestoreModal';
import { SuperadminDataRestoreOperationsEmptyState } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/components/SuperadminDataRestoreOperationsEmptyState';
import SuperadminDataRestoreOperationsSectionBoundary from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/components/SuperadminDataRestoreOperationsSectionBoundary';
import { AlertCircle, RotateCcw, RefreshCw, Database, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

export function SuperadminDataRestoreOperationsMain() {
  const t = useTranslations('SUPERADMIN_DATA_RESTORE_OPERATIONS');
  const {
    overview,
    isOverviewPending,
    snapshots,
    isSnapshotsPending,
    snapshotsError,
    drills,
    isFetching,
    refetchAll,
    triggerDrill,
    isTriggeringDrill,
    executeRestore,
    isRestoring,
    verifyChecksum,
    isVerifyingChecksum,
    selectedSnapshot,
    scopeFilter,
    searchQuery,
    isRestoreModalOpen,
    setScopeFilter,
    setSearchQuery,
    openRestoreModal,
    closeRestoreModal,
    resetFilters,
  } = useSuperadminDataRestoreOperations();

  if (isOverviewPending || isSnapshotsPending) {
    return <SuperadminDataRestoreOperationsSkeleton />;
  }

  if (snapshotsError) {
    return (
      <div
        role="alert"
        className="p-4 rounded-xl bg-danger-bg border border-border text-danger-text flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-danger-text shrink-0" aria-hidden="true" />
          <span className="text-xs font-medium">
            {t('error_load_snapshots')}
          </span>
        </div>
        <button
          type="button"
          onClick={() => void refetchAll()}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-on-danger bg-danger hover:opacity-90 rounded-lg motion-safe:transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          {t('retry')}
        </button>
      </div>
    );
  }

  const lastDrill = drills.length > 0 ? drills[0] : null;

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
        <button
          type="button"
          onClick={() => void refetchAll()}
          disabled={isFetching}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-text-primary bg-surface hover:bg-surface-hover disabled:opacity-50 border border-border rounded-xl motion-safe:transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'motion-safe:animate-spin' : ''}`} aria-hidden="true" />
          {t('refresh')}
        </button>
      </div>

      {overview && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-2xl bg-card border border-border shadow-card">
            <div className="flex items-center justify-between text-xs text-text-secondary">
              <span>{t('kpi_total_snapshots')}</span>
              <Database className="w-4 h-4 text-info-text" aria-hidden="true" />
            </div>
            <p className="text-xl font-bold text-text-primary mt-1 font-mono tabular-nums">
              {overview.totalSnapshots}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-card border border-border shadow-card">
            <div className="flex items-center justify-between text-xs text-text-secondary">
              <span>{t('kpi_verified')}</span>
              <CheckCircle2 className="w-4 h-4 text-success-text" aria-hidden="true" />
            </div>
            <p className="text-xl font-bold text-text-primary mt-1 font-mono tabular-nums">
              {overview.verifiedSnapshots}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-card border border-border shadow-card">
            <div className="flex items-center justify-between text-xs text-text-secondary">
              <span>{t('kpi_latest_drill')}</span>
              <ShieldCheck className="w-4 h-4 text-success-text" aria-hidden="true" />
            </div>
            <p className="text-sm font-bold text-text-primary mt-2">
              {overview.lastDrillResult.status}
            </p>
          </div>
        </div>
      )}

      {/* 1. Tenant Isolation Assurance Law Banner */}
      <SuperadminDataRestoreOperationsTenantIsolationBanner
        guaranteed={overview?.tenantIsolationGuarantee ?? true}
      />

      {/* 2. Automated Restore Verification & Sandbox Drills */}
      <SuperadminDataRestoreOperationsSectionBoundary title={t('boundary_drill')}>
        <SuperadminDataRestoreOperationsSandboxDrillCard
          lastDrill={lastDrill}
          onTriggerDrill={() => {
            const targetSnapshotId = snapshots[0]?.id;
            if (!targetSnapshotId) {
              toast.error(t('toast_no_snapshot'));
              return;
            }
            triggerDrill({
              snapshotId: targetSnapshotId,
              notes: 'Weekly automated sandbox disaster recovery verification',
            });
          }}
          isTriggering={isTriggeringDrill}
        />
      </SuperadminDataRestoreOperationsSectionBoundary>

      {/* 3. Backup History Snapshot Catalog */}
      <SuperadminDataRestoreOperationsSectionBoundary title={t('boundary_catalog')}>
        {snapshots.length === 0 ? (
          <SuperadminDataRestoreOperationsEmptyState onResetFilters={resetFilters} />
        ) : (
          <SuperadminDataRestoreOperationsSnapshotsTable
            snapshots={snapshots}
            scopeFilter={scopeFilter}
            onScopeFilterChange={setScopeFilter}
            searchQuery={searchQuery}
            onSearchQueryChange={setSearchQuery}
            onSelectRestore={openRestoreModal}
            onVerifyChecksum={verifyChecksum}
            isVerifyingChecksum={isVerifyingChecksum}
          />
        )}
      </SuperadminDataRestoreOperationsSectionBoundary>

      {/* 4. Double Verification Authorized Restore Dialog */}
      <SuperadminDataRestoreOperationsRestoreModal
        isOpen={isRestoreModalOpen}
        snapshot={selectedSnapshot}
        onClose={closeRestoreModal}
        onConfirm={(formData) => executeRestore(formData)}
        isSubmitting={isRestoring}
      />
    </div>
  );
}
