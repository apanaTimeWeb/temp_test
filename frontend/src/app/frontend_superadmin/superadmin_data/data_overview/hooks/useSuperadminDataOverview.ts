// hooks/useSuperadminDataOverview.ts
// Custom hook isolating queries, mutations, idempotency, and business flow for Superadmin Data Overview

import { useMemo, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { SUPERADMIN_DATA_OVERVIEW_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_data/data_overview/api/superadmin_data_overview.query_keys';
import {
  fetchSuperadminDataOverviewMetrics,
  fetchSuperadminDataOverviewRpoRto,
  fetchSuperadminDataOverviewActivity,
  fetchSuperadminDataOverviewStorage,
  triggerSuperadminQuickBackup,
  runSuperadminRestoreDrill,
} from '@/app/frontend_superadmin/superadmin_data/data_overview/api/superadmin_data_overview.api';
import { useSuperadminDataOverviewStore } from '@/app/frontend_superadmin/superadmin_data/data_overview/state/useSuperadminDataOverviewStore';
import type { SuperadminDataQuickBackupPayload } from '@/app/frontend_superadmin/superadmin_data/data_overview/schemas/superadmin_data_overview.schemas';
import { readDataOverviewCacheScope } from '@/app/frontend_superadmin/superadmin_data/data_overview/utils/SuperadminDataOverviewScope';

function unwrapDataPayload<T>(res: { success?: boolean; message?: string; data?: T | null }): T | undefined {
  if (res && typeof res === 'object' && 'success' in res && !res.success) {
    throw new Error(res.message || 'Failed to load data overview');
  }
  return res.data ?? undefined;
}

export function useSuperadminDataOverview() {
  const queryClient = useQueryClient();
  const cacheScope = useMemo(() => readDataOverviewCacheScope(), []);
  const quickBackupIntentRef = useRef<{ sig: string; key: string } | null>(null);
  const restoreDrillKeyRef = useRef<string | null>(null);
  const {
    isQuickBackupModalOpen, isSimulatingDrill, activityFilter, selectedCategory,
    openQuickBackupModal, closeQuickBackupModal, setActivityFilter, setSelectedCategory, setIsSimulatingDrill,
  } = useSuperadminDataOverviewStore();

  const metricsQuery = useQuery({
    queryKey: SUPERADMIN_DATA_OVERVIEW_QUERY_KEYS.scopedMetrics(cacheScope),
    queryFn: async () => unwrapDataPayload(await fetchSuperadminDataOverviewMetrics()),
    staleTime: 30000,
  });
  const rpoRtoQuery = useQuery({
    queryKey: SUPERADMIN_DATA_OVERVIEW_QUERY_KEYS.scopedRpoRto(cacheScope),
    queryFn: async () => unwrapDataPayload(await fetchSuperadminDataOverviewRpoRto()),
    staleTime: 30000,
  });
  const activityQuery = useQuery({
    queryKey: SUPERADMIN_DATA_OVERVIEW_QUERY_KEYS.scopedActivity(cacheScope),
    queryFn: async () => unwrapDataPayload(await fetchSuperadminDataOverviewActivity()),
    staleTime: 30000,
  });
  const storageQuery = useQuery({
    queryKey: SUPERADMIN_DATA_OVERVIEW_QUERY_KEYS.scopedStorage(cacheScope),
    queryFn: async () => unwrapDataPayload(await fetchSuperadminDataOverviewStorage()),
    staleTime: 60000,
  });

  const quickBackupMutation = useMutation({
    mutationFn: async (payload: SuperadminDataQuickBackupPayload) => {
      const sig = JSON.stringify(payload);
      if (quickBackupIntentRef.current?.sig !== sig) {
        quickBackupIntentRef.current = { sig, key: createIdempotencyKey() };
      }
      const res = await triggerSuperadminQuickBackup(payload, quickBackupIntentRef.current.key);
      if (res && typeof res === 'object' && 'success' in res && !res.success) throw new Error(res.message);
      return res;
    },
    onSuccess: (data) => {
      quickBackupIntentRef.current = null;
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_DATA_OVERVIEW_QUERY_KEYS.scopedAll(cacheScope) });
      toast.success(data.message || 'Quick Backup Snapshot initiated successfully!', { id: 'quick-backup-success' });
      closeQuickBackupModal();
    },
    onError: (err: Error) => {
      toast.error('Failed to initiate quick backup', { id: 'quick-backup-error' });
    },
  });

  const filteredActivity = (activityQuery.data || []).filter(
    (item) => activityFilter === 'ALL' || item.type === activityFilter,
  );

  const restoreDrillMutation = useMutation({
    mutationFn: async () => {
      setIsSimulatingDrill(true);
      if (!restoreDrillKeyRef.current) restoreDrillKeyRef.current = createIdempotencyKey();
      const res = await runSuperadminRestoreDrill(restoreDrillKeyRef.current);
      return unwrapDataPayload(res);
    },
    onSuccess: (data) => {
      restoreDrillKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_DATA_OVERVIEW_QUERY_KEYS.scopedAll(cacheScope) });
      toast.success(
        `Restore Drill Passed! Verified ${data?.tablesVerified ?? 0} database relations in ${data?.durationMs ?? 0}ms.`,
        { id: 'drill-success' },
      );
    },
    onError: (err: Error) => {
      toast.error('Restore drill failed', { id: 'drill-error' });
    },
    onSettled: () => setIsSimulatingDrill(false),
  });

  return {
    metrics: metricsQuery.data, rpoRto: rpoRtoQuery.data, activities: filteredActivity, storage: storageQuery.data,
    isLoading: metricsQuery.isPending || rpoRtoQuery.isPending,
    isError: metricsQuery.isError || rpoRtoQuery.isError,
    errorMessage: metricsQuery.error?.message || rpoRtoQuery.error?.message,
    refetch: () => {
      void metricsQuery.refetch();
      void rpoRtoQuery.refetch();
      void activityQuery.refetch();
      void storageQuery.refetch();
    },
    isQuickBackupModalOpen, isSimulatingDrill, activityFilter, selectedCategory,
    openQuickBackupModal, closeQuickBackupModal, setActivityFilter, setSelectedCategory,
    triggerQuickBackup: quickBackupMutation.mutate,
    isSubmittingQuickBackup: quickBackupMutation.isPending,
    handleSimulateSandboxDrill: () => restoreDrillMutation.mutate(),
  };
}
