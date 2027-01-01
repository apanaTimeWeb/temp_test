'use client';
// RESPONSIBILITY: Own TanStack Query v5 state, session-scoped caching, and filtering for Branch Management.
// DATA FLOW: API (fetchSuperadminBranchesApi/Libraries/AuditLogs) -> TanStack Query -> PageClient.
import { useState, useCallback, useMemo, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { getCurrentUser } from '@/lib/auth';
import { logger } from '@/lib/logger';
import {
  fetchSuperadminBranchAuditLogsApi,
  fetchSuperadminBranchesApi,
  fetchSuperadminBranchesLibrariesApi,
} from '@/app/frontend_superadmin/superadmin_branches/branches_overview/api/superadmin_branches_overview.api';
import {
  SUPERADMIN_BRANCHES_OVERVIEW_QUERY_KEYS,
  type BranchesOverviewQueryScope,
} from '@/app/frontend_superadmin/superadmin_branches/branches_overview/api/superadmin_branches_overview.query_keys';
import { useSuperadminBranchesOverviewMutations } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/hooks/useSuperadminBranchesOverviewMutations';
import { extractBranchesArray } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/utils/superadmin_branches_overview_envelope';
import { BranchesOverviewRequestError } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/utils/superadmin_branches_overview_error';
import { buildLocalAuditEntry, mapLibraryLookupRows, normalizeBranchRecord } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/utils/superadmin_branches_overview_mappers';
import { filterBranchesByTerm } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/utils/superadmin_branches_overview_utils';
import type {
  SuperadminBranchRecord,
  BranchAuditLog,
  BranchOperatingStatus,
  SuperadminLibraryOption,
} from '@/app/frontend_superadmin/superadmin_branches/branches_overview/types/SuperadminBranchesOverviewTypes';

function readSessionScope(): BranchesOverviewQueryScope {
  const user = getCurrentUser('superadmin');
  return {
    userId: typeof user?.userId === 'string' ? user.userId : typeof user?.id === 'string' ? user.id : undefined,
    tenantId: typeof user?.tenantId === 'string' ? user.tenantId : undefined,
    branchId: typeof user?.branchId === 'string' ? user.branchId : null,
  };
}

export function useSuperadminBranchesOverview() {
  const t = useTranslations('SUPERADMIN_BRANCHES.OVERVIEW');
  const queryClient = useQueryClient();
  const scope = useMemo(() => readSessionScope(), []);
  const listKey = useMemo(() => SUPERADMIN_BRANCHES_OVERVIEW_QUERY_KEYS.scopedList(scope, { limit: 100 }), [scope]);
  const librariesKey = useMemo(() => SUPERADMIN_BRANCHES_OVERVIEW_QUERY_KEYS.scopedLibraries(scope), [scope]);

  const [auditLogs, setAuditLogs] = useState<BranchAuditLog[]>([]);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedLibraryId, setSelectedLibraryId] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | BranchOperatingStatus>('all');

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const branchesQuery = useQuery<SuperadminBranchRecord[]>({
    queryKey: listKey,
    queryFn: async () => {
      const res = await fetchSuperadminBranchesApi();
      if (!res.success) {
        const failure = res as { statusCode?: number; errorCode?: string };
        throw new BranchesOverviewRequestError('LOAD_ERROR', failure.statusCode, failure.errorCode);
      }
      return (extractBranchesArray(res) ?? []).map(normalizeBranchRecord);
    },
  });

  const librariesQuery = useQuery<SuperadminLibraryOption[]>({
    queryKey: librariesKey,
    queryFn: async () => {
      const res = await fetchSuperadminBranchesLibrariesApi();
      if (!res.success) {
        const failure = res as { statusCode?: number; errorCode?: string };
        throw new BranchesOverviewRequestError('LOAD_ERROR', failure.statusCode, failure.errorCode);
      }
      return mapLibraryLookupRows(extractBranchesArray(res) ?? []);
    },
  });

  useEffect(() => {
    if (branchesQuery.error) {
      toast.error(t('LOAD_ERROR'), { id: 'superadmin:branches_overview:load-error' });
    }
  }, [branchesQuery.error, t]);

  const branches = useMemo(() => branchesQuery.data ?? [], [branchesQuery.data]);
  const availableLibraries = useMemo(() => librariesQuery.data ?? [], [librariesQuery.data]);

  const setBranchesCache = useCallback(
    (updater: (prev: SuperadminBranchRecord[]) => SuperadminBranchRecord[]) => {
      queryClient.setQueryData<SuperadminBranchRecord[]>(listKey, (prev) => updater(prev ?? []));
    },
    [listKey, queryClient],
  );

  const refetch = useCallback(async () => {
    await Promise.all([branchesQuery.refetch(), librariesQuery.refetch()]);
  }, [branchesQuery, librariesQuery]);

  const loadBranchAuditLogs = useCallback(async (branchId: string) => {
    if (typeof fetchSuperadminBranchAuditLogsApi !== 'function') return;
    try {
      const res = await fetchSuperadminBranchAuditLogsApi(branchId);
      const items = extractBranchesArray(res);
      if (!res.success || !items) return;
      const persisted = items as BranchAuditLog[];
      setAuditLogs((prev) => {
        const sessionLogs = prev.filter((l) => l.branchId !== branchId || l.id.startsWith('log-'));
        const seenIds = new Set(persisted.map((l) => l.id));
        return [...persisted, ...sessionLogs.filter((l) => !seenIds.has(l.id))];
      });
    } catch (err) {
      // Keep existing session audit logs visible when audit endpoint is unavailable in test mocks.
      logger.warn('Failed to load branch audit logs', { branchId, error: err instanceof Error ? err.message : String(err) });
    }
  }, []);

  const recordAudit = useCallback((log: Omit<BranchAuditLog, 'id' | 'timestamp'>) => {
    setAuditLogs((prev) => [buildLocalAuditEntry(log), ...prev]);
  }, []);

  const mutations = useSuperadminBranchesOverviewMutations({
    branches,
    setBranchesCache,
    availableLibraries,
    recordAudit,
    onBranchQuotaChange: () => { void queryClient.invalidateQueries({ queryKey: librariesKey }); },
  });

  const filteredBranches = useMemo(
    () => filterBranchesByTerm(branches, debouncedSearch, selectedLibraryId, statusFilter),
    [branches, debouncedSearch, selectedLibraryId, statusFilter],
  );

  return {
    branches, filteredBranches, auditLogs,
    isLoading: branchesQuery.isLoading, isFetching: branchesQuery.isFetching || librariesQuery.isFetching,
    isError: branchesQuery.isError, error: branchesQuery.error instanceof Error ? branchesQuery.error : null,
    refetch, loadBranchAuditLogs,
    search, setSearch, selectedLibraryId, setSelectedLibraryId, statusFilter, setStatusFilter,
    availableLibraries, ...mutations,
  };
}
