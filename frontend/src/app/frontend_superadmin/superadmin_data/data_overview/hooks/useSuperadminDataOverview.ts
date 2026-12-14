// hooks/useSuperadminDataOverview.ts
// Custom hook isolating queries, mutations and business flow for Superadmin Data Overview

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

function unwrapDataPayload<T>(res: { success?: boolean; message?: string; data?: T | null }): T | undefined {
  if (res && typeof res === 'object' && 'success' in res && !res.success) {
    throw new Error(res.message || 'Failed to load data overview');
  }
  return res.data ?? undefined;
}

export function useSuperadminDataOverview() {
  const queryClient = useQueryClient();
  const {
    isQuickBackupModalOpen,
    isSimulatingDrill,
    activityFilter,
    selectedCategory,
    openQuickBackupModal,
    closeQuickBackupModal,
    setActivityFilter,
    setSelectedCategory,
    setIsSimulatingDrill,
  } = useSuperadminDataOverviewStore();

  const metricsQuery = useQuery({
    queryKey: SUPERADMIN_DATA_OVERVIEW_QUERY_KEYS.metrics(),
    queryFn: async () => unwrapDataPayload(await fetchSuperadminDataOverviewMetrics()),
    staleTime: 30000,
  });

  const rpoRtoQuery = useQuery({
    queryKey: SUPERADMIN_DATA_OVERVIEW_QUERY_KEYS.rpoRto(),
    queryFn: async () => unwrapDataPayload(await fetchSuperadminDataOverviewRpoRto()),
    staleTime: 30000,
  });

  const activityQuery = useQuery({
    queryKey: SUPERADMIN_DATA_OVERVIEW_QUERY_KEYS.activity(),
    queryFn: async () => unwrapDataPayload(await fetchSuperadminDataOverviewActivity()),
    staleTime: 30000,
  });

  const storageQuery = useQuery({
    queryKey: SUPERADMIN_DATA_OVERVIEW_QUERY_KEYS.storage(),
    queryFn: async () => unwrapDataPayload(await fetchSuperadminDataOverviewStorage()),
    staleTime: 60000,
  });

  const quickBackupMutation = useMutation({
    mutationFn: async (payload: SuperadminDataQuickBackupPayload) => {
      const idempotencyKey = createIdempotencyKey();
      const res = await triggerSuperadminQuickBackup(payload, idempotencyKey);
      if (res && typeof res === 'object' && 'success' in res && !res.success) throw new Error(res.message);
      return res;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: SUPERADMIN_DATA_OVERVIEW_QUERY_KEYS.all });
      toast.success(data.message || 'Quick Backup Snapshot initiated successfully!', {
        id: 'quick-backup-success',
      });
      closeQuickBackupModal();
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to initiate quick backup', {
        id: 'quick-backup-error',
      });
    },
  });

  const filteredActivity = (activityQuery.data || []).filter((item) => {
    if (activityFilter === 'ALL') return true;
    return item.type === activityFilter;
  });

  const restoreDrillMutation = useMutation({
    mutationFn: async () => {
      setIsSimulatingDrill(true);
      const res = await runSuperadminRestoreDrill(createIdempotencyKey());
      return unwrapDataPayload(res);
    },
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_DATA_OVERVIEW_QUERY_KEYS.all });
      const tables = data?.tablesVerified ?? 0;
      const ms = data?.durationMs ?? 0;
      toast.success(`Restore Drill Passed! Verified ${tables} database relations in ${ms}ms.`, {
        id: 'drill-success',
      });
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Restore drill failed', { id: 'drill-error' });
    },
    onSettled: () => {
      setIsSimulatingDrill(false);
    },
  });

  const handleSimulateSandboxDrill = () => {
    restoreDrillMutation.mutate();
  };

  return {
    metrics: metricsQuery.data,
    rpoRto: rpoRtoQuery.data,
    activities: filteredActivity,
    storage: storageQuery.data,
    isLoading: metricsQuery.isPending || rpoRtoQuery.isPending,
    isError: metricsQuery.isError || rpoRtoQuery.isError,
    errorMessage: metricsQuery.error?.message || rpoRtoQuery.error?.message,
    refetch: () => {
      metricsQuery.refetch();
      rpoRtoQuery.refetch();
      activityQuery.refetch();
      storageQuery.refetch();
    },
    isQuickBackupModalOpen,
    isSimulatingDrill,
    activityFilter,
    selectedCategory,
    openQuickBackupModal,
    closeQuickBackupModal,
    setActivityFilter,
    setSelectedCategory,
    triggerQuickBackup: quickBackupMutation.mutate,
    isSubmittingQuickBackup: quickBackupMutation.isPending,
    handleSimulateSandboxDrill,
  };
}
