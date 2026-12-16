// components/SuperadminDataBackupOperationsMain.tsx
// RESPONSIBILITY: Root client orchestrator for Superadmin Backup Operations. Owns layout and modals; no direct fetch calls.
'use client';

import React from 'react';
import Link from 'next/link';
import { CalendarClock, Plus, AlertCircle, RefreshCw, History } from 'lucide-react';
import { SUPERADMIN_DATA_BACKUP_OPERATIONS_ROUTES } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/config/superadmin_data_backup_operations.url_config';
import { useSuperadminDataBackupOperations } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/hooks/useSuperadminDataBackupOperations';
import { SuperadminDataBackupOperationsFullSnapshotCard } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/components/SuperadminDataBackupOperationsFullSnapshotCard';
import { SuperadminDataBackupOperationsSchedulesTable } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/components/SuperadminDataBackupOperationsSchedulesTable';
import { SuperadminDataBackupOperationsScheduleModal } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/components/SuperadminDataBackupOperationsScheduleModal';
import { SuperadminDataBackupOperationsFullBackupModal } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/components/SuperadminDataBackupOperationsFullBackupModal';
import { SuperadminDataBackupOperationsSkeleton } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/components/SuperadminDataBackupOperationsSkeleton';
import { SuperadminDataBackupOperationsEmptyState } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/components/SuperadminDataBackupOperationsEmptyState';

export function SuperadminDataBackupOperationsMain() {
  const {
    schedules,
    isLoading,
    isFetching,
    isError,
    errorMessage,
    refetch,
    searchFilter,
    setSearchFilter,
    isCreateScheduleModalOpen,
    isFullBackupModalOpen,
    selectedScheduleForEdit,
    openCreateScheduleModal,
    closeCreateScheduleModal,
    openFullBackupModal,
    closeFullBackupModal,
    createSchedule,
    isCreatingSchedule,
    updateSchedule,
    isUpdatingSchedule,
    toggleSchedule,
    triggerFullPlatformBackup,
    isSubmittingFullBackup,
  } = useSuperadminDataBackupOperations();

  if (isLoading) {
    return <SuperadminDataBackupOperationsSkeleton />;
  }

  if (isError) {
    return (
      <div className="p-6 rounded-xl border border-border bg-danger-bg text-danger-text space-y-3" data-testid="data_backup-error" role="alert">
        <div className="flex items-center gap-2 font-bold text-sm">
          <AlertCircle size={18} />
          Failed to load backup schedules
        </div>
        <p className="text-xs text-danger-text">{errorMessage || 'An error occurred contacting the backup scheduler daemon.'}</p>
        <button
          type="button"
          onClick={refetch}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-danger hover:opacity-90 text-on-danger motion-safe:transition-colors cursor-pointer"
        >
          <RefreshCw size={12} />
          Retry Connection
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="superadmin_data_backup_operations-main">
      {/* ── Top Header Toolbar ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border">
        <div className="flex items-center gap-3">
          <span className="p-2.5 rounded-xl bg-warning-bg text-warning-text">
            <CalendarClock size={24} />
          </span>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-text-primary flex flex-wrap items-center gap-2">
              Automated Backup Schedules & Policies
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-warning-bg text-warning-text font-bold border border-border">
                RPO Governance
              </span>
            </h1>
            <p className="text-xs text-text-secondary mt-0.5">
              Continuous WAL replication, multi-cloud targets, and automated retention windows
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold border border-border bg-surface hover:bg-surface-hover text-text-primary motion-safe:transition-colors cursor-pointer disabled:opacity-60"
            data-testid="data_backup-refresh-btn"
          >
            <RefreshCw size={13} className={isFetching ? 'motion-safe:animate-spin' : ''} />
            <span>{isFetching ? 'Refreshing…' : 'Refresh'}</span>
          </button>

          <Link
            href={SUPERADMIN_DATA_BACKUP_OPERATIONS_ROUTES.restore}
            className="group inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold border border-border bg-success-bg hover:opacity-90 text-success-text motion-safe:transition-all motion-safe:duration-300 shadow-sm motion-safe:active:scale-[0.97] cursor-pointer"
            data-testid="data_backup-view-history-btn"
          >
            <span className="p-1 rounded-md bg-card text-success-text border border-border motion-safe:group-hover:scale-110 motion-safe:transition-transform">
              <History size={13} />
            </span>
            <span>Backup History & Snapshots</span>
          </Link>

          <button
            type="button"
            onClick={() => openCreateScheduleModal()}
            className="group inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold bg-primary hover:bg-primary-hover text-on-primary motion-safe:transition-all motion-safe:duration-300 shadow-sm motion-safe:hover:scale-[1.02] motion-safe:active:scale-[0.97] cursor-pointer"
            data-testid="data_backup-open-create-btn"
          >
            <span className="p-1 rounded-md bg-surface text-primary-text border border-border motion-safe:group-hover:rotate-90 motion-safe:transition-transform motion-safe:duration-300">
              <Plus size={13} />
            </span>
            <span>Create Backup Policy</span>
          </button>
        </div>
      </div>

      {/* ── 1. Full Platform Disaster Recovery Banner ── */}
      <SuperadminDataBackupOperationsFullSnapshotCard onTriggerFullBackup={openFullBackupModal} />

      {/* ── 2. Active Schedules Table or Empty State ── */}
      {schedules.length === 0 && !searchFilter ? (
        <SuperadminDataBackupOperationsEmptyState onCreateSchedule={() => openCreateScheduleModal()} />
      ) : (
        <SuperadminDataBackupOperationsSchedulesTable
          schedules={schedules}
          searchFilter={searchFilter}
          onSearchChange={setSearchFilter}
          onToggleStatus={toggleSchedule}
          onEditSchedule={(schedule) => openCreateScheduleModal(schedule)}
        />
      )}

      {/* ── Create / Edit Schedule Modal ── */}
      <SuperadminDataBackupOperationsScheduleModal
        isOpen={isCreateScheduleModalOpen}
        initialSchedule={selectedScheduleForEdit}
        onClose={closeCreateScheduleModal}
        onSubmit={(values) =>
          selectedScheduleForEdit
            ? updateSchedule(selectedScheduleForEdit.id, values)
            : createSchedule(values)
        }
        isSubmitting={isCreatingSchedule || isUpdatingSchedule}
      />

      {/* ── Full Platform Backup Modal ── */}
      <SuperadminDataBackupOperationsFullBackupModal
        isOpen={isFullBackupModalOpen}
        onClose={closeFullBackupModal}
        onSubmit={triggerFullPlatformBackup}
        isSubmitting={isSubmittingFullBackup}
      />
    </div>
  );
}
