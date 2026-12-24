// frontend/src/app/frontend_superadmin/superadmin_data/data_import_migration/hooks/useSuperadminDataImportMigration.ts
import { useMemo, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { superadminDataImportMigrationKeys } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/api/superadmin_data_import_migration.query_keys';
import {
  fetchImportOverview, fetchImportBatches, fetchImportMigrationLibraries, fetchImportMigrationBranches,
  runPreflightValidation, commitImportBatch, rollbackImportBatch,
  downloadBatchErrorsCsv, downloadAllImportErrorsCsv,
} from '@/app/frontend_superadmin/superadmin_data/data_import_migration/api/superadmin_data_import_migration.api';
import { useSuperadminDataImportMigrationStore } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/state/useSuperadminDataImportMigrationStore';
import type { PreflightValidatePayload, CommitImportPayload } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/types/superadmin_data_import_migration.types';
import { readImportMigrationCacheScope } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/utils/SuperadminDataImportMigrationScope';
import { formatImportErrorTag } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/utils/SuperadminDataImportMigrationError';

type IntentKey = { sig: string; key: string };
const getIntentKey = (ref: React.MutableRefObject<IntentKey | null>, payload: unknown) => {
  const sig = JSON.stringify(payload);
  if (ref.current?.sig !== sig) ref.current = { sig, key: createIdempotencyKey() };
  return ref.current.key;
};

export function useSuperadminDataImportMigration() {
  const t = useTranslations('SUPERADMIN_DATA_IMPORT_MIGRATION');
  const queryClient = useQueryClient();
  const cacheScope = useMemo(() => readImportMigrationCacheScope(), []);
  const preflightIntentRef = useRef<IntentKey | null>(null);
  const commitIntentRef = useRef<IntentKey | null>(null);
  const rollbackKeysRef = useRef<Map<string, string>>(new Map());
  const {
    activePreflightResult, filterStatus, filterTenant,
    setActivePreflightResult, setFilterStatus, setFilterTenant, clearPreflight, resetFilters,
  } = useSuperadminDataImportMigrationStore();

  const overviewKey = superadminDataImportMigrationKeys.scopedOverview(cacheScope);
  const batchesPrefixKey = superadminDataImportMigrationKeys.scopedBatches(cacheScope);
  const librariesKey = superadminDataImportMigrationKeys.scopedLibraries(cacheScope);

  const overviewQuery = useQuery({ queryKey: overviewKey, queryFn: fetchImportOverview, staleTime: 60 * 1000 });
  const batchesQuery = useQuery({
    queryKey: superadminDataImportMigrationKeys.scopedBatches(cacheScope, { status: filterStatus, tenantId: filterTenant }),
    queryFn: () => fetchImportBatches({ status: filterStatus, tenantId: filterTenant }),
    staleTime: 15 * 1000,
  });
  const librariesQuery = useQuery({ queryKey: librariesKey, queryFn: fetchImportMigrationLibraries, staleTime: 60 * 1000 });
  const branchesQuery = useQuery({ queryKey: [...librariesKey, 'branches'], queryFn: fetchImportMigrationBranches, staleTime: 60 * 1000 });

  const invalidateBatches = () => {
    void queryClient.invalidateQueries({ queryKey: batchesPrefixKey });
    void queryClient.invalidateQueries({ queryKey: overviewKey });
  };

  const preflightMutation = useMutation({
    mutationFn: (payload: PreflightValidatePayload) => runPreflightValidation(payload, getIntentKey(preflightIntentRef, payload)),
    onSuccess: (data) => {
      preflightIntentRef.current = null;
      setActivePreflightResult(data);
      invalidateBatches();
      if (data.canProceed) toast.success(t('toast_preflight_ok', { count: data.validRows }), { id: 'import-preflight-ok' });
      else toast.warning(t('toast_preflight_warn', { invalid: data.invalidRows, duplicate: data.duplicateRows }), { id: 'import-preflight-warn' });
    },
    onError: (err) => toast.error(`${t('toast_preflight_err')}${formatImportErrorTag(err)}`, { id: 'import-preflight-err' }),
  });

  const commitMutation = useMutation({
    mutationFn: (payload: CommitImportPayload) => commitImportBatch(payload, getIntentKey(commitIntentRef, payload)),
    onSuccess: (batch) => {
      commitIntentRef.current = null;
      clearPreflight();
      invalidateBatches();
      toast.success(t('toast_commit_ok', { batchNumber: batch.batchNumber }), { id: 'import-commit-ok' });
    },
    onError: (err) => toast.error(`${t('toast_commit_err')}${formatImportErrorTag(err)}`, { id: 'import-commit-err' }),
  });

  const rollbackMutation = useMutation({
    mutationFn: async (batchId: string) => {
      let key = rollbackKeysRef.current.get(batchId);
      if (!key) { key = createIdempotencyKey(); rollbackKeysRef.current.set(batchId, key); }
      const res = await rollbackImportBatch(batchId, key);
      rollbackKeysRef.current.delete(batchId);
      return res;
    },
    onSuccess: () => {
      invalidateBatches();
      toast.success(t('toast_rollback_ok'), { id: 'import-rollback-ok' });
    },
    onError: (err) => toast.error(`${t('toast_rollback_err')}${formatImportErrorTag(err)}`, { id: 'import-rollback-err' }),
  });

  const downloadBatchCsvMutation = useMutation({
    mutationFn: ({ batchId, batchNumber }: { batchId: string; batchNumber?: string }) => downloadBatchErrorsCsv(batchId, batchNumber),
    onSuccess: () => toast.success(t('toast_batch_csv_ok'), { id: 'import-batch-csv-ok' }),
    onError: (err) => toast.error(`${t('toast_batch_csv_err')}${formatImportErrorTag(err)}`, { id: 'import-batch-csv-err' }),
  });

  const downloadAllCsvMutation = useMutation({
    mutationFn: () => downloadAllImportErrorsCsv(),
    onSuccess: () => toast.success(t('toast_all_csv_ok'), { id: 'import-all-csv-ok' }),
    onError: (err) => toast.error(`${t('toast_all_csv_err')}${formatImportErrorTag(err)}`, { id: 'import-all-csv-err' }),
  });

  return {
    overview: overviewQuery.data, isOverviewPending: overviewQuery.isPending, overviewError: overviewQuery.error,
    batches: batchesQuery.data ?? [], isBatchesPending: batchesQuery.isPending, batchesError: batchesQuery.error,
    isFetching: overviewQuery.isFetching || batchesQuery.isFetching,
    refetchAll: async () => { await Promise.all([overviewQuery.refetch(), batchesQuery.refetch(), librariesQuery.refetch(), branchesQuery.refetch()]); },
    libraries: librariesQuery.data ?? [], isLibrariesPending: librariesQuery.isPending, librariesError: librariesQuery.error,
    branches: branchesQuery.data ?? [], isBranchesPending: branchesQuery.isPending,
    runPreflight: preflightMutation.mutate, isValidating: preflightMutation.isPending, preflightError: preflightMutation.error,
    commitImport: commitMutation.mutate, isCommitting: commitMutation.isPending, commitError: commitMutation.error,
    rollbackBatch: rollbackMutation.mutate, isRollingBack: rollbackMutation.isPending, rollbackError: rollbackMutation.error,
    downloadBatchErrors: downloadBatchCsvMutation.mutate, downloadAllErrors: downloadAllCsvMutation.mutate,
    isDownloadingErrors: downloadBatchCsvMutation.isPending || downloadAllCsvMutation.isPending,
    activePreflightResult, filterStatus, filterTenant,
    setActivePreflightResult, setFilterStatus, setFilterTenant, clearPreflight, resetFilters,
  };
}
