'use client';
// RESPONSIBILITY: Own state, query hydration, and filtering for Branch Management (Module 03).
// DATA FLOW: API (fetchSuperadminBranchesApi) -> useSuperadminBranchesOverview -> SuperadminBranchesOverviewPageClient.
import { useState, useCallback, useMemo, useEffect } from 'react';
import { toast } from 'sonner';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import {
  fetchSuperadminBranchAuditLogsApi,
  fetchSuperadminBranchesApi,
  fetchSuperadminBranchesLibrariesApi,
} from '@/app/frontend_superadmin/superadmin_branches/branches_overview/api/superadmin_branches_overview.api';
import { useSuperadminBranchesOverviewMutations } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/hooks/useSuperadminBranchesOverviewMutations';
import type {
  SuperadminBranchRecord,
  BranchAuditLog,
  BranchOperatingStatus,
  SuperadminLibraryOption,
} from '@/app/frontend_superadmin/superadmin_branches/branches_overview/types/SuperadminBranchesOverviewTypes';

export function useSuperadminBranchesOverview() {
  const [branches, setBranches] = useState<SuperadminBranchRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<BranchAuditLog[]>([]);
  const [availableLibraries, setAvailableLibraries] = useState<SuperadminLibraryOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false);
  const [isError, setIsError] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [search, setSearch] = useState('');
  const [selectedLibraryId, setSelectedLibraryId] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | BranchOperatingStatus>('all');

  const refetch = useCallback(async () => {
    setIsFetching(true);
    setIsError(false);
    setError(null);
    try {
      const [branchesRes, librariesRes] = await Promise.all([
        fetchSuperadminBranchesApi(),
        fetchSuperadminBranchesLibrariesApi(),
      ]);
      if (!branchesRes.success) {
        throw new Error(branchesRes.message || 'Failed to load branches');
      }
      const items = extractSuperadminArray(branchesRes);
      if (items) {
        setBranches(items as SuperadminBranchRecord[]);
      }
      if (librariesRes.success) {
        const libItems = extractSuperadminArray(librariesRes);
        if (libItems && libItems.length > 0) {
          const mapped = libItems
            .map((raw) => {
              const lib = raw as Record<string, unknown>;
              return {
                id: String(lib.id ?? ''),
                name: String(lib.name ?? lib.libraryName ?? 'Library'),
                plan: String(lib.plan ?? 'Pro'),
                maxBranchesAllowed: Number(lib.maxBranchesAllowed ?? lib.maxBranches ?? 10),
                currentBranchCount: Number(lib.branches ?? lib.currentBranchCount ?? 0),
              };
            })
            .filter((l) => Boolean(l.id));
          if (mapped.length > 0) setAvailableLibraries(mapped);
        }
      }
    } catch (err) {
      const e = err instanceof Error ? err : new Error('Failed to load branches');
      setIsError(true);
      setError(e);
      toast.error(e.message, { id: 'superadmin:branches_overview:load-error' });
    } finally {
      setIsLoading(false);
      setIsFetching(false);
    }
  }, []);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  const loadBranchAuditLogs = useCallback(async (branchId: string) => {
    if (typeof fetchSuperadminBranchAuditLogsApi !== 'function') return;
    try {
      const res = await fetchSuperadminBranchAuditLogsApi(branchId);
      const items = extractSuperadminArray(res);
      if (!res.success || !items) return;
      const persisted = items as BranchAuditLog[];
      setAuditLogs((prev) => {
        const sessionLogs = prev.filter((l) => l.branchId !== branchId || l.id.startsWith('log-'));
        const seenIds = new Set(persisted.map((l) => l.id));
        const merged = [...persisted, ...sessionLogs.filter((l) => !seenIds.has(l.id))];
        return merged;
      });
    } catch {
      // Keep existing session audit logs visible when audit endpoint is unavailable in test mocks.
    }
  }, []);

  const recordAudit = useCallback((log: Omit<BranchAuditLog, 'id' | 'timestamp'>) => {
    const newLog: BranchAuditLog = {
      ...log,
      id: `log-${globalThis.crypto?.randomUUID?.() ?? Date.now()}`,
      timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    setAuditLogs((prev) => [newLog, ...prev]);
  }, []);

  const mutations = useSuperadminBranchesOverviewMutations({
    branches,
    setBranches,
    availableLibraries,
    recordAudit,
  });

  const filteredBranches = useMemo(() => {
    return branches.filter((b) => {
      const term = search.trim().toLowerCase();
      const matchSearch =
        !term ||
        (b.name ?? '').toLowerCase().includes(term) ||
        (b.code ?? '').toLowerCase().includes(term) ||
        (b.city ?? '').toLowerCase().includes(term) ||
        (b.libraryName ?? '').toLowerCase().includes(term) ||
        (b.managerName ?? '').toLowerCase().includes(term);
      const matchLibrary = selectedLibraryId === 'all' || b.libraryId === selectedLibraryId;
      const matchStatus = statusFilter === 'all' || b.status === statusFilter;
      return matchSearch && matchStatus && matchLibrary;
    });
  }, [branches, search, selectedLibraryId, statusFilter]);

  return {
    branches,
    filteredBranches,
    auditLogs,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
    loadBranchAuditLogs,
    search,
    setSearch,
    selectedLibraryId,
    setSelectedLibraryId,
    statusFilter,
    setStatusFilter,
    availableLibraries,
    ...mutations,
  };
}
