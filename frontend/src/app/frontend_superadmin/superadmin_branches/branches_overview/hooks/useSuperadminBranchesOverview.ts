'use client';
// RESPONSIBILITY: Own state, query hydration, and filtering for Branch Management (Module 03).
// DATA FLOW: API (fetchSuperadminBranchesApi) -> useSuperadminBranchesOverview -> SuperadminBranchesOverviewPageClient.
import { useState, useCallback, useMemo, useEffect } from 'react';
import { toast } from 'sonner';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import {
  fetchSuperadminBranchesApi,
  fetchSuperadminBranchesLibrariesApi,
} from '@/app/frontend_superadmin/superadmin_branches/branches_overview/api/superadmin_branches_overview.api';
import { useSuperadminBranchesOverviewMutations } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/hooks/useSuperadminBranchesOverviewMutations';
import type { SuperadminBranchRecord, BranchAuditLog, BranchOperatingStatus } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/types/SuperadminBranchesOverviewTypes';
import { INITIAL_BRANCHES_DATA, INITIAL_BRANCH_AUDIT_LOGS, SUPERADMIN_AVAILABLE_LIBRARIES } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/constants/SuperadminBranchesOverviewData';

export function useSuperadminBranchesOverview() {
  const [branches, setBranches] = useState<SuperadminBranchRecord[]>(() =>
    isFrontendDemoModeEnabled() ? INITIAL_BRANCHES_DATA : [],
  );
  const [auditLogs, setAuditLogs] = useState<BranchAuditLog[]>(() =>
    isFrontendDemoModeEnabled() ? INITIAL_BRANCH_AUDIT_LOGS : [],
  );
  const [availableLibraries, setAvailableLibraries] = useState<typeof SUPERADMIN_AVAILABLE_LIBRARIES>(() =>
    isFrontendDemoModeEnabled() ? SUPERADMIN_AVAILABLE_LIBRARIES : [],
  );
  const [search, setSearch] = useState('');
  const [selectedLibraryId, setSelectedLibraryId] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | BranchOperatingStatus>('all');

  useEffect(() => {
    let active = true;
    void fetchSuperadminBranchesApi()
      .then((res) => {
        const items = extractSuperadminArray(res);
        if (active && items) {
          setBranches(items as SuperadminBranchRecord[]);
        }
      })
      .catch((err) => {
        if (active) {
          toast.error(err instanceof Error ? err.message : 'Failed to load branches', {
            id: 'superadmin:branches_overview:load-error',
          });
        }
      });
    void fetchSuperadminBranchesLibrariesApi()
      .then((res) => {
        const items = extractSuperadminArray(res);
        if (!active || !items || items.length === 0) return;
        const mapped = items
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
      })
      .catch((err) => {
        if (active) {
          toast.error(err instanceof Error ? err.message : 'Failed to load libraries lookup', {
            id: 'superadmin:branches_overview:libraries-load-error',
          });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const recordAudit = useCallback((log: Omit<BranchAuditLog, 'id' | 'timestamp'>) => {
    const newLog: BranchAuditLog = {
      ...log,
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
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
      const matchSearch =
        !search.trim() ||
        b.name.toLowerCase().includes(search.toLowerCase()) ||
        b.code.toLowerCase().includes(search.toLowerCase()) ||
        b.city.toLowerCase().includes(search.toLowerCase()) ||
        b.libraryName.toLowerCase().includes(search.toLowerCase()) ||
        b.managerName.toLowerCase().includes(search.toLowerCase());
      const matchLibrary = selectedLibraryId === 'all' || b.libraryId === selectedLibraryId;
      const matchStatus = statusFilter === 'all' || b.status === statusFilter;
      return matchSearch && matchStatus && matchLibrary;
    });
  }, [branches, search, selectedLibraryId, statusFilter]);

  return {
    branches,
    filteredBranches,
    auditLogs,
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
