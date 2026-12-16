// frontend/src/app/frontend_superadmin/superadmin_data/data_restore_operations/hooks/useSuperadminDataRestoreOperations.ts
/**
 * @file useSuperadminDataRestoreOperations.ts
 * @description Master data hook orchestrating queries and mutations for Backup History,
 * Point-in-time Restore, Snapshot Checksum Verification, and Sandbox Drills.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { superadminDataRestoreOperationsKeys } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/api/superadmin_data_restore_operations.query_keys';
import {
  fetchRestoreOverview,
  fetchBackupSnapshots,
  fetchDrillHistory,
  executeRestore,
  triggerSandboxDrill,
  verifySnapshotChecksum,
} from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/api/superadmin_data_restore_operations.api';
import { useSuperadminDataRestoreOperationsStore } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/state/useSuperadminDataRestoreOperationsStore';
import type { RestoreExecutionRequest } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/types/superadmin_data_restore_operations.types';

export function useSuperadminDataRestoreOperations() {
  const queryClient = useQueryClient();
  const {
    selectedSnapshot,
    scopeFilter,
    searchQuery,
    isRestoreModalOpen,
    isDrillModalOpen,
    activeRestoreJobId,
    setSelectedSnapshot,
    setScopeFilter,
    setSearchQuery,
    openRestoreModal,
    closeRestoreModal,
    openDrillModal,
    closeDrillModal,
    setActiveRestoreJobId,
    resetFilters,
  } = useSuperadminDataRestoreOperationsStore();

  const overviewQuery = useQuery({
    queryKey: superadminDataRestoreOperationsKeys.overview(),
    queryFn: fetchRestoreOverview,
    staleTime: 60 * 1000,
  });

  const snapshotsQuery = useQuery({
    queryKey: superadminDataRestoreOperationsKeys.snapshots({ scope: scopeFilter, search: searchQuery }),
    queryFn: () => fetchBackupSnapshots({ scope: scopeFilter, search: searchQuery }),
    staleTime: 30 * 1000,
  });

  const drillsQuery = useQuery({
    queryKey: superadminDataRestoreOperationsKeys.drills(),
    queryFn: fetchDrillHistory,
    staleTime: 60 * 1000,
  });

  const restoreMutation = useMutation({
    mutationFn: (payload: RestoreExecutionRequest) => executeRestore(payload),
    onSuccess: (data) => {
      setActiveRestoreJobId(data.restoreJobId);
      closeRestoreModal();
      toast.success('Restore operation queued for verification.', { id: 'restore-exec-ok' });
      queryClient.invalidateQueries({ queryKey: superadminDataRestoreOperationsKeys.all });
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to execute restore operation.', { id: 'restore-exec-err' });
    },
  });

  const drillMutation = useMutation({
    mutationFn: ({ snapshotId, notes }: { snapshotId: string; notes: string }) =>
      triggerSandboxDrill(snapshotId, notes),
    onSuccess: () => {
      closeDrillModal();
      toast.success('Sandbox disaster recovery drill triggered.', { id: 'restore-drill-ok' });
      queryClient.invalidateQueries({ queryKey: superadminDataRestoreOperationsKeys.drills() });
      queryClient.invalidateQueries({ queryKey: superadminDataRestoreOperationsKeys.overview() });
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to trigger sandbox drill.', { id: 'restore-drill-err' });
    },
  });

  const verifyChecksumMutation = useMutation({
    mutationFn: (snapshotId: string) => verifySnapshotChecksum(snapshotId),
    onSuccess: () => {
      toast.success('Snapshot SHA-256 checksum verified in PostgreSQL.', { id: 'verify-checksum-ok' });
      queryClient.invalidateQueries({ queryKey: superadminDataRestoreOperationsKeys.all });
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to verify snapshot checksum.', { id: 'verify-checksum-err' });
    },
  });

  const refetchAll = async () => {
    await Promise.all([
      overviewQuery.refetch(),
      snapshotsQuery.refetch(),
      drillsQuery.refetch(),
    ]);
  };

  return {
    overview: overviewQuery.data,
    isOverviewPending: overviewQuery.isPending,
    overviewError: overviewQuery.error,

    snapshots: snapshotsQuery.data ?? [],
    isSnapshotsPending: snapshotsQuery.isPending,
    snapshotsError: snapshotsQuery.error,

    drills: drillsQuery.data ?? [],
    isDrillsPending: drillsQuery.isPending,
    drillsError: drillsQuery.error,

    isFetching: overviewQuery.isFetching || snapshotsQuery.isFetching || drillsQuery.isFetching,
    refetchAll,

    executeRestore: restoreMutation.mutate,
    isRestoring: restoreMutation.isPending,
    restoreError: restoreMutation.error,

    triggerDrill: drillMutation.mutate,
    isTriggeringDrill: drillMutation.isPending,
    drillError: drillMutation.error,

    verifyChecksum: verifyChecksumMutation.mutate,
    isVerifyingChecksum: verifyChecksumMutation.isPending,

    // Store state & setters
    selectedSnapshot,
    scopeFilter,
    searchQuery,
    isRestoreModalOpen,
    isDrillModalOpen,
    activeRestoreJobId,
    setSelectedSnapshot,
    setScopeFilter,
    setSearchQuery,
    openRestoreModal,
    closeRestoreModal,
    openDrillModal,
    closeDrillModal,
    setActiveRestoreJobId,
    resetFilters,
  };
}
