// frontend/src/app/frontend_superadmin/superadmin_data/data_restore_operations/components/SuperadminDataRestoreOperationsMain.tsx
'use client';

/**
 * @file SuperadminDataRestoreOperationsMain.tsx
 * @description Main orchestrator component for Backup History, Point-in-time Restore,
 * and Regular Sandbox Restore Drills with Multi-Tenant Isolation Enforcement.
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
import { AlertCircle, RotateCcw } from 'lucide-react';

export function SuperadminDataRestoreOperationsMain() {
  const {
    overview,
    isOverviewPending,
    snapshots,
    isSnapshotsPending,
    snapshotsError,
    drills,
    triggerDrill,
    isTriggeringDrill,
    executeRestore,
    isRestoring,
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
          <AlertCircle className="w-5 h-5 text-danger-text shrink-0" />
          <span className="text-xs font-medium">
            Failed to load backup snapshots history: {snapshotsError.message}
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

  const lastDrill = drills.length > 0 ? drills[0] : null;

  return (
    <div className="space-y-6">
      {/* 1. Tenant Isolation Assurance Law Banner */}
      <SuperadminDataRestoreOperationsTenantIsolationBanner
        guaranteed={overview?.tenantIsolationGuarantee ?? true}
      />

      {/* 2. Automated Restore Verification & Sandbox Drills */}
      <SuperadminDataRestoreOperationsSandboxDrillCard
        lastDrill={lastDrill}
        onTriggerDrill={() => {
          const targetSnapshotId = snapshots[0]?.id;
          if (!targetSnapshotId) {
            toast.error('No backup snapshot available to run sandbox drill.');
            return;
          }
          triggerDrill({
            snapshotId: targetSnapshotId,
            notes: 'Weekly automated sandbox disaster recovery verification',
          });
        }}
        isTriggering={isTriggeringDrill}
      />

      {/* 3. Backup History Snapshot Catalog */}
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
        />
      )}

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
