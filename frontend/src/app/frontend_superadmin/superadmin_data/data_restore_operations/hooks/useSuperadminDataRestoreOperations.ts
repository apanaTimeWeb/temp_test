// frontend/src/app/frontend_superadmin/superadmin_data/data_restore_operations/hooks/useSuperadminDataRestoreOperations.ts
import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { superadminDataRestoreOperationsKeys } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/api/superadmin_data_restore_operations.query_keys';
import {
  fetchRestoreOverview, fetchBackupSnapshots, fetchDrillHistory,
  executeRestore, triggerSandboxDrill, verifySnapshotChecksum,
} from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/api/superadmin_data_restore_operations.api';
import { useSuperadminDataRestoreOperationsStore } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/state/useSuperadminDataRestoreOperationsStore';
import type { RestoreExecutionRequest } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/types/superadmin_data_restore_operations.types';
import { readRestoreOperationsCacheScope } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/utils/SuperadminDataRestoreOperationsScope';
import { formatRestoreErrorTag } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/utils/SuperadminDataRestoreOperationsError';

type IntentKey = { sig: string; key: string };
const getIntentKey = (ref: React.MutableRefObject<IntentKey | null>, payload: unknown) => {
  const sig = JSON.stringify(payload);
  if (ref.current?.sig !== sig) ref.current = { sig, key: createIdempotencyKey() };
  return ref.current.key;
};

export function useSuperadminDataRestoreOperations() {
  const t = useTranslations('SUPERADMIN_DATA_RESTORE_OPERATIONS');
  const queryClient = useQueryClient();
  const cacheScope = useMemo(() => readRestoreOperationsCacheScope(), []);
  const restoreIntentRef = useRef<IntentKey | null>(null);
  const drillIntentRef = useRef<IntentKey | null>(null);
  const checksumKeysRef = useRef<Map<string, string>>(new Map());
  const {
    selectedSnapshot, scopeFilter, searchQuery, isRestoreModalOpen, isDrillModalOpen, activeRestoreJobId,
    setSelectedSnapshot, setScopeFilter, setSearchQuery, openRestoreModal, closeRestoreModal,
    openDrillModal, closeDrillModal, setActiveRestoreJobId, resetFilters,
  } = useSuperadminDataRestoreOperationsStore();

  const [debouncedSearch, setDebouncedSearch] = useState(searchQuery);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(searchQuery.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const overviewQuery = useQuery({
    queryKey: superadminDataRestoreOperationsKeys.scopedOverview(cacheScope),
    queryFn: fetchRestoreOverview,
    staleTime: 60 * 1000,
  });
  const snapshotsQuery = useQuery({
    queryKey: superadminDataRestoreOperationsKeys.scopedSnapshots(cacheScope, { scope: scopeFilter, search: debouncedSearch }),
    queryFn: () => fetchBackupSnapshots({ scope: scopeFilter, search: debouncedSearch }),
    staleTime: 30 * 1000,
  });
  const drillsQuery = useQuery({
    queryKey: superadminDataRestoreOperationsKeys.scopedDrills(cacheScope),
    queryFn: fetchDrillHistory,
    staleTime: 60 * 1000,
  });

  const restoreMutation = useMutation({
    mutationFn: (payload: RestoreExecutionRequest) => executeRestore(payload, getIntentKey(restoreIntentRef, payload)),
    onSuccess: (data) => {
      restoreIntentRef.current = null;
      setActiveRestoreJobId(data.restoreJobId);
      closeRestoreModal();
      toast.success(t('toast_restore_ok'), { id: 'restore-exec-ok' });
      void queryClient.invalidateQueries({ queryKey: superadminDataRestoreOperationsKeys.scopedAll(cacheScope) });
    },
    onError: (err) => toast.error(`${t('toast_restore_err')}${formatRestoreErrorTag(err)}`, { id: 'restore-exec-err' }),
  });

  const drillMutation = useMutation({
    mutationFn: (args: { snapshotId: string; notes: string }) =>
      triggerSandboxDrill(args.snapshotId, args.notes, getIntentKey(drillIntentRef, args)),
    onSuccess: () => {
      drillIntentRef.current = null;
      closeDrillModal();
      toast.success(t('toast_drill_ok'), { id: 'restore-drill-ok' });
      void queryClient.invalidateQueries({ queryKey: superadminDataRestoreOperationsKeys.scopedDrills(cacheScope) });
      void queryClient.invalidateQueries({ queryKey: superadminDataRestoreOperationsKeys.scopedOverview(cacheScope) });
    },
    onError: (err) => toast.error(`${t('toast_drill_err')}${formatRestoreErrorTag(err)}`, { id: 'restore-drill-err' }),
  });

  const verifyChecksumMutation = useMutation({
    mutationFn: async (snapshotId: string) => {
      let key = checksumKeysRef.current.get(snapshotId);
      if (!key) { key = createIdempotencyKey(); checksumKeysRef.current.set(snapshotId, key); }
      const res = await verifySnapshotChecksum(snapshotId, key);
      checksumKeysRef.current.delete(snapshotId);
      return res;
    },
    onSuccess: () => {
      toast.success(t('toast_checksum_ok'), { id: 'verify-checksum-ok' });
      void queryClient.invalidateQueries({ queryKey: superadminDataRestoreOperationsKeys.scopedAll(cacheScope) });
    },
    onError: (err) => toast.error(`${t('toast_checksum_err')}${formatRestoreErrorTag(err)}`, { id: 'verify-checksum-err' }),
  });

  const refetchAll = async () => {
    await Promise.all([overviewQuery.refetch(), snapshotsQuery.refetch(), drillsQuery.refetch()]);
  };

  return {
    overview: overviewQuery.data, isOverviewPending: overviewQuery.isPending, overviewError: overviewQuery.error,
    snapshots: snapshotsQuery.data ?? [], isSnapshotsPending: snapshotsQuery.isPending, snapshotsError: snapshotsQuery.error,
    drills: drillsQuery.data ?? [], isDrillsPending: drillsQuery.isPending, drillsError: drillsQuery.error,
    isFetching: overviewQuery.isFetching || snapshotsQuery.isFetching || drillsQuery.isFetching, refetchAll,
    executeRestore: restoreMutation.mutate, isRestoring: restoreMutation.isPending, restoreError: restoreMutation.error,
    triggerDrill: drillMutation.mutate, isTriggeringDrill: drillMutation.isPending, drillError: drillMutation.error,
    verifyChecksum: verifyChecksumMutation.mutate, isVerifyingChecksum: verifyChecksumMutation.isPending,
    selectedSnapshot, scopeFilter, searchQuery, isRestoreModalOpen, isDrillModalOpen, activeRestoreJobId,
    setSelectedSnapshot, setScopeFilter, setSearchQuery, openRestoreModal, closeRestoreModal,
    openDrillModal, closeDrillModal, setActiveRestoreJobId, resetFilters,
  };
}
