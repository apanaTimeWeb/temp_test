// frontend/src/app/frontend_superadmin/superadmin_data/data_export_management/hooks/useSuperadminDataExportManagement.ts
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { superadminDataExportManagementKeys } from '@/app/frontend_superadmin/superadmin_data/data_export_management/api/superadmin_data_export_management.query_keys';
import {
  fetchExportOverview, fetchExportJobs, fetchExportTenants,
  fetchExportBranches, triggerDataExport, cancelExportJob, downloadExportJob,
} from '@/app/frontend_superadmin/superadmin_data/data_export_management/api/superadmin_data_export_management.api';
import { useSuperadminDataExportManagementStore } from '@/app/frontend_superadmin/superadmin_data/data_export_management/state/useSuperadminDataExportManagementStore';
import type { CreateExportPayload } from '@/app/frontend_superadmin/superadmin_data/data_export_management/types/superadmin_data_export_management.types';
import { readExportManagementCacheScope } from '@/app/frontend_superadmin/superadmin_data/data_export_management/utils/SuperadminDataExportManagementScope';
import { formatExportErrorTag } from '@/app/frontend_superadmin/superadmin_data/data_export_management/utils/SuperadminDataExportManagementError';

export function useSuperadminDataExportManagement() {
  const t = useTranslations('SUPERADMIN_DATA_EXPORT_MANAGEMENT');
  const queryClient = useQueryClient();
  const cacheScope = useMemo(() => readExportManagementCacheScope(), []);
  const exportIntentRef = useRef<{ sig: string; key: string } | null>(null);
  const cancelKeysRef = useRef<Map<string, string>>(new Map());
  const autoOpenedFromQueryRef = useRef(false);
  const [downloadingJobId, setDownloadingJobId] = useState<string | null>(null);
  const {
    isExportModalOpen, preselectedScope, preselectedTenantId, preselectedBranchId,
    filterScope, filterStatus, openExportModal, closeExportModal, setFilterScope, setFilterStatus, resetFilters,
  } = useSuperadminDataExportManagementStore();

  const overviewKey = superadminDataExportManagementKeys.scopedOverview(cacheScope);
  const jobsPrefixKey = superadminDataExportManagementKeys.scopedJobs(cacheScope);

  const overviewQuery = useQuery({ queryKey: overviewKey, queryFn: fetchExportOverview, staleTime: 60 * 1000 });
  const jobsQuery = useQuery({
    queryKey: superadminDataExportManagementKeys.scopedJobs(cacheScope, { scope: filterScope, status: filterStatus }),
    queryFn: () => fetchExportJobs({ scope: filterScope, status: filterStatus }),
    staleTime: 15 * 1000,
  });
  const tenantsQuery = useQuery({
    queryKey: superadminDataExportManagementKeys.scopedTenants(cacheScope),
    queryFn: fetchExportTenants,
    staleTime: 5 * 60 * 1000,
  });
  const branchesQuery = useQuery({
    queryKey: superadminDataExportManagementKeys.scopedBranches(cacheScope),
    queryFn: () => fetchExportBranches(),
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    if (autoOpenedFromQueryRef.current || typeof window === 'undefined') return;
    if (tenantsQuery.isPending || branchesQuery.isPending) return;
    const sp = new URLSearchParams(window.location.search);
    const qLib = sp.get('libraryId') ?? sp.get('tenantId');
    const qBranch = sp.get('branchId');
    const qScope = sp.get('scope') === 'BRANCH' || qBranch ? 'BRANCH' : 'TENANT';
    if (!qLib) return;
    autoOpenedFromQueryRef.current = true;
    openExportModal(qScope, qLib, qScope === 'BRANCH' ? qBranch : null);
  }, [tenantsQuery.isPending, branchesQuery.isPending, openExportModal]);

  const exportMutation = useMutation({
    mutationFn: (payload: CreateExportPayload) => {
      const sig = JSON.stringify(payload);
      if (exportIntentRef.current?.sig !== sig) exportIntentRef.current = { sig, key: createIdempotencyKey() };
      return triggerDataExport(payload, exportIntentRef.current.key);
    },
    onSuccess: (job) => {
      exportIntentRef.current = null;
      toast.success(t('toast_export_queued', { exportNumber: job.exportNumber }), { id: `export-queued-${job.id}` });
      closeExportModal();
      void queryClient.invalidateQueries({ queryKey: jobsPrefixKey });
      void queryClient.invalidateQueries({ queryKey: overviewKey });
    },
    onError: (err) => toast.error(`${t('toast_export_err')}${formatExportErrorTag(err)}`, { id: 'export-trigger-err' }),
  });

  const cancelMutation = useMutation({
    mutationFn: async (id: string) => {
      let key = cancelKeysRef.current.get(id);
      if (!key) { key = createIdempotencyKey(); cancelKeysRef.current.set(id, key); }
      const res = await cancelExportJob(id, key);
      cancelKeysRef.current.delete(id);
      return res;
    },
    onSuccess: () => {
      toast.success(t('toast_cancel_ok'), { id: 'export-cancel-ok' });
      void queryClient.invalidateQueries({ queryKey: jobsPrefixKey });
      void queryClient.invalidateQueries({ queryKey: overviewKey });
    },
    onError: (err) => toast.error(`${t('toast_cancel_err')}${formatExportErrorTag(err)}`, { id: 'export-cancel-err' }),
  });

  const handleDownloadExport = useCallback(async (jobId: string, exportNumber: string, format: string, downloadFileName?: string | null) => {
    const upper = format.toUpperCase();
    const ext = upper === 'JSON' ? 'json' : upper === 'XLSX' ? 'xlsx' : upper === 'ZIP' ? 'zip' : 'csv';
    const fallbackName = downloadFileName?.trim() || `${exportNumber || jobId}.${ext}`;
    setDownloadingJobId(jobId);
    try {
      const { blob, fileName } = await downloadExportJob(jobId, fallbackName);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      toast.error(t('toast_download_err'), { id: `export-dl-err-${jobId}` });
    } finally {
      setDownloadingJobId(null);
    }
  }, [t]);

  return {
    overview: overviewQuery.data, isOverviewPending: overviewQuery.isPending, overviewError: overviewQuery.error,
    isRefreshing: overviewQuery.isFetching || jobsQuery.isFetching,
    refetchAll: () => { void Promise.all([overviewQuery.refetch(), jobsQuery.refetch(), tenantsQuery.refetch(), branchesQuery.refetch()]); },
    jobs: jobsQuery.data ?? [], isJobsPending: jobsQuery.isPending, jobsError: jobsQuery.error,
    tenants: tenantsQuery.data ?? [], isTenantsPending: tenantsQuery.isPending,
    branches: branchesQuery.data ?? [], isBranchesPending: branchesQuery.isPending,
    triggerExport: exportMutation.mutate, isTriggeringExport: exportMutation.isPending, exportError: exportMutation.error,
    cancelExport: cancelMutation.mutate, isCancelling: cancelMutation.isPending,
    downloadingJobId, handleDownloadExport,
    isExportModalOpen, preselectedScope, preselectedTenantId, preselectedBranchId,
    filterScope, filterStatus, openExportModal, closeExportModal, setFilterScope, setFilterStatus, resetFilters,
  };
}
