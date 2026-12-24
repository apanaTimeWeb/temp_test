// hooks/useSuperadminDataOverview.ts
// Custom hook isolating queries, mutations, idempotency, and business flow for Superadmin Data Overview

import { useCallback, useMemo, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { SUPERADMIN_DATA_OVERVIEW_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_data/data_overview/api/superadmin_data_overview.query_keys';
import {
  downloadSuperadminBackup,
  fetchSuperadminDataOverviewActivity,
  fetchSuperadminDataOverviewMetrics,
  fetchSuperadminDataOverviewRpoRto,
  fetchSuperadminDataOverviewStorage,
  runSuperadminRestoreDrill,
  triggerSuperadminQuickBackup,
} from '@/app/frontend_superadmin/superadmin_data/data_overview/api/superadmin_data_overview.api';
import { useSuperadminDataOverviewStore } from '@/app/frontend_superadmin/superadmin_data/data_overview/state/useSuperadminDataOverviewStore';
import type { SuperadminDataQuickBackupPayload } from '@/app/frontend_superadmin/superadmin_data/data_overview/schemas/superadmin_data_overview.schemas';
import { readDataOverviewCacheScope } from '@/app/frontend_superadmin/superadmin_data/data_overview/utils/SuperadminDataOverviewScope';
import { formatDataOverviewErrorTag } from '@/app/frontend_superadmin/superadmin_data/data_overview/utils/SuperadminDataOverviewError';

function unwrapDataPayload<T>(res: { success?: boolean; data?: T | null }): T | undefined {
  if (res && typeof res === 'object' && 'success' in res && !res.success) {
    throw new Error('Failed to load data overview');
  }
  return res.data ?? undefined;
}

export function useSuperadminDataOverview() {
  const t = useTranslations('SUPERADMIN_DATA_OVERVIEW_COPY');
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
      if (quickBackupIntentRef.current?.sig !== sig) quickBackupIntentRef.current = { sig, key: createIdempotencyKey() };
      const res = await triggerSuperadminQuickBackup(payload, quickBackupIntentRef.current.key);
      if (res && typeof res === 'object' && 'success' in res && !res.success) throw new Error('Failed to create local backup');
      return res;
    },
    onSuccess: () => {
      quickBackupIntentRef.current = null;
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_DATA_OVERVIEW_QUERY_KEYS.scopedAll(cacheScope) });
      toast.success(t('TOAST_QUICK_BACKUP_OK'), { id: 'quick-backup-success' });
      closeQuickBackupModal();
    },
    onError: (err) => {
      toast.error(`${t('TOAST_QUICK_BACKUP_ERR')}${formatDataOverviewErrorTag(err)}`, { id: 'quick-backup-error' });
    },
  });

  const restoreDrillMutation = useMutation({
    mutationFn: async () => {
      setIsSimulatingDrill(true);
      if (!restoreDrillKeyRef.current) restoreDrillKeyRef.current = createIdempotencyKey();
      return unwrapDataPayload(await runSuperadminRestoreDrill(restoreDrillKeyRef.current));
    },
    onSuccess: (data) => {
      restoreDrillKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_DATA_OVERVIEW_QUERY_KEYS.scopedAll(cacheScope) });
      toast.success(t('TOAST_DRILL_OK', { tables: data?.tablesVerified ?? 0, ms: data?.durationMs ?? 0 }), { id: 'drill-success' });
    },
    onError: (err) => {
      toast.error(`${t('TOAST_DRILL_ERR')}${formatDataOverviewErrorTag(err)}`, { id: 'drill-error' });
    },
    onSettled: () => setIsSimulatingDrill(false),
  });

  const handleDownloadBackup = useCallback(async (backupId: string) => {
    try {
      await downloadSuperadminBackup(backupId);
      toast.success(t('TOAST_DOWNLOAD_OK'), { id: 'backup-download-ok' });
    } catch {
      toast.error(t('TOAST_DOWNLOAD_ERR'), { id: 'backup-download-err' });
    }
  }, [t]);

  const filteredActivity = (activityQuery.data || []).filter((item) => activityFilter === 'ALL' || item.type === activityFilter);

  return {
    metrics: metricsQuery.data, rpoRto: rpoRtoQuery.data, activities: filteredActivity, storage: storageQuery.data,
    isLoading: metricsQuery.isPending || rpoRtoQuery.isPending,
    isError: metricsQuery.isError || rpoRtoQuery.isError,
    errorMessage: metricsQuery.isError || rpoRtoQuery.isError ? t('ERR_BODY') : undefined,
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
    handleDownloadBackup,
  };
}
