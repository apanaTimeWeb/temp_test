// frontend/src/app/frontend_superadmin/superadmin_data/data_import_migration/hooks/useSuperadminDataImportMigration.ts
/**
 * @file useSuperadminDataImportMigration.ts
 * @description Hook managing data queries and mutations for Import Management,
 * Pre-flight Validation, Error CSV Export, and Rollback Snapshots.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { superadminDataImportMigrationKeys } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/api/superadmin_data_import_migration.query_keys';
import {
  fetchImportOverview,
  fetchImportBatches,
  fetchImportMigrationLibraries,
  runPreflightValidation,
  commitImportBatch,
  rollbackImportBatch,
  downloadBatchErrorsCsv,
  downloadAllImportErrorsCsv,
} from '@/app/frontend_superadmin/superadmin_data/data_import_migration/api/superadmin_data_import_migration.api';
import { useSuperadminDataImportMigrationStore } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/state/useSuperadminDataImportMigrationStore';
import type {
  PreflightValidatePayload,
  CommitImportPayload,
} from '@/app/frontend_superadmin/superadmin_data/data_import_migration/types/superadmin_data_import_migration.types';

export function useSuperadminDataImportMigration() {
  const queryClient = useQueryClient();
  const {
    activePreflightResult,
    filterStatus,
    filterTenant,
    setActivePreflightResult,
    setFilterStatus,
    setFilterTenant,
    clearPreflight,
    resetFilters,
  } = useSuperadminDataImportMigrationStore();

  const overviewQuery = useQuery({
    queryKey: superadminDataImportMigrationKeys.overview(),
    queryFn: fetchImportOverview,
    staleTime: 60 * 1000,
  });

  const batchesQuery = useQuery({
    queryKey: superadminDataImportMigrationKeys.batches({ status: filterStatus, tenantId: filterTenant }),
    queryFn: () => fetchImportBatches({ status: filterStatus, tenantId: filterTenant }),
    staleTime: 15 * 1000,
  });

  const librariesQuery = useQuery({
    queryKey: superadminDataImportMigrationKeys.libraries(),
    queryFn: fetchImportMigrationLibraries,
    staleTime: 60 * 1000,
  });

  const preflightMutation = useMutation({
    mutationFn: (payload: PreflightValidatePayload) => runPreflightValidation(payload),
    onSuccess: (data) => {
      setActivePreflightResult(data);
      queryClient.invalidateQueries({ queryKey: superadminDataImportMigrationKeys.batches() });
      queryClient.invalidateQueries({ queryKey: superadminDataImportMigrationKeys.overview() });
      if (data.canProceed) {
        toast.success(`Pre-flight validation passed (${data.validRows} valid rows)`, { id: 'import-preflight-ok' });
      } else {
        toast.warning(`Pre-flight detected ${data.invalidRows} invalid & ${data.duplicateRows} duplicate rows`, { id: 'import-preflight-warn' });
      }
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Pre-flight validation failed', { id: 'import-preflight-err' });
    },
  });

  const commitMutation = useMutation({
    mutationFn: (payload: CommitImportPayload) => commitImportBatch(payload),
    onSuccess: (batch) => {
      clearPreflight();
      queryClient.invalidateQueries({ queryKey: superadminDataImportMigrationKeys.batches() });
      queryClient.invalidateQueries({ queryKey: superadminDataImportMigrationKeys.overview() });
      toast.success(`Batch ${batch.batchNumber} committed successfully`, { id: 'import-commit-ok' });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to commit migration batch', { id: 'import-commit-err' });
    },
  });

  const rollbackMutation = useMutation({
    mutationFn: (batchId: string) => rollbackImportBatch(batchId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: superadminDataImportMigrationKeys.batches() });
      queryClient.invalidateQueries({ queryKey: superadminDataImportMigrationKeys.overview() });
      toast.success('Migration batch rolled back cleanly', { id: 'import-rollback-ok' });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to roll back migration batch', { id: 'import-rollback-err' });
    },
  });

  const downloadBatchCsvMutation = useMutation({
    mutationFn: ({ batchId, batchNumber }: { batchId: string; batchNumber?: string }) =>
      downloadBatchErrorsCsv(batchId, batchNumber),
    onSuccess: () => {
      toast.success('Batch error CSV exported', { id: 'import-batch-csv-ok' });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to export batch errors CSV', { id: 'import-batch-csv-err' });
    },
  });

  const downloadAllCsvMutation = useMutation({
    mutationFn: () => downloadAllImportErrorsCsv(),
    onSuccess: () => {
      toast.success('All validation errors CSV exported', { id: 'import-all-csv-ok' });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to export validation errors CSV', { id: 'import-all-csv-err' });
    },
  });

  const refetchAll = async () => {
    await Promise.all([
      overviewQuery.refetch(),
      batchesQuery.refetch(),
      librariesQuery.refetch(),
    ]);
  };

  return {
    overview: overviewQuery.data,
    isOverviewPending: overviewQuery.isPending,
    overviewError: overviewQuery.error,

    batches: batchesQuery.data ?? [],
    isBatchesPending: batchesQuery.isPending,
    batchesError: batchesQuery.error,
    isFetching: overviewQuery.isFetching || batchesQuery.isFetching,
    refetchAll,

    libraries: librariesQuery.data ?? [],
    isLibrariesPending: librariesQuery.isPending,
    librariesError: librariesQuery.error,

    runPreflight: preflightMutation.mutate,
    isValidating: preflightMutation.isPending,
    preflightError: preflightMutation.error,

    commitImport: commitMutation.mutate,
    isCommitting: commitMutation.isPending,
    commitError: commitMutation.error,

    rollbackBatch: rollbackMutation.mutate,
    isRollingBack: rollbackMutation.isPending,
    rollbackError: rollbackMutation.error,

    downloadBatchErrors: downloadBatchCsvMutation.mutate,
    downloadAllErrors: downloadAllCsvMutation.mutate,
    isDownloadingErrors: downloadBatchCsvMutation.isPending || downloadAllCsvMutation.isPending,

    // Store state & controls
    activePreflightResult,
    filterStatus,
    filterTenant,
    setActivePreflightResult,
    setFilterStatus,
    setFilterTenant,
    clearPreflight,
    resetFilters,
  };
}
