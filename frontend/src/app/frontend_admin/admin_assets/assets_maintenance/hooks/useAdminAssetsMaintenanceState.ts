// RESPONSIBILITY: State, debounced search, pagination, and tenant-scoped queries for admin assets maintenance.
// FLOW: AdminAssetsMaintenancePage -> useAdminAssetsMaintenanceState -> admin_assets_maintenance.api.ts

'use client';

import {
  fetchAdminAssetsMaintenanceKpis,
  fetchAdminAssetsMaintenanceLogs,
} from '@/app/frontend_admin/admin_assets/assets_maintenance/api/admin_assets_maintenance.api';
import {
  adminAssetsMaintenanceQueryKeys,
  buildMaintenanceScopeKey,
} from '@/app/frontend_admin/admin_assets/assets_maintenance/api/admin_assets_maintenance.query_keys';
import {
  ADMIN_ASSETS_MAINTENANCE_DEBOUNCE_MS,
  ADMIN_ASSETS_MAINTENANCE_DEFAULT_PAGE_SIZE,
} from '@/app/frontend_admin/admin_assets/assets_maintenance/constants/admin_assets_maintenance.constants';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { getCurrentUser } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';

export function useAdminAssetsMaintenanceState() {
  const { branches, selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();
  const currentUser = getCurrentUser('admin');
  const libraryId = (selectedBranch as { libraryId?: string } | null)?.libraryId ?? currentUser?.libraryId ?? null;
  const userId = currentUser?.userId ?? null;
  const role = currentUser?.role ?? 'admin';
  const contextBranchId = !isAllBranches && selectedBranchId && selectedBranchId !== 'ALL' ? selectedBranchId : 'ALL';

  const [branchFilter, setBranchFilter] = useState<string>(contextBranchId);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [page, setPage] = useState<number>(0);
  const [pageSize, setPageSize] = useState<number>(ADMIN_ASSETS_MAINTENANCE_DEFAULT_PAGE_SIZE);

  useEffect(() => {
    setBranchFilter(contextBranchId);
    setPage(0);
  }, [contextBranchId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(0);
    }, ADMIN_ASSETS_MAINTENANCE_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const effectiveBranchId = branchFilter !== 'ALL' ? branchFilter : undefined;
  const scope = useMemo(
    () => ({ role, libraryId, branchId: effectiveBranchId ?? null, userId }),
    [role, libraryId, effectiveBranchId, userId],
  );
  const scopeKey = buildMaintenanceScopeKey(scope);
  const prevScopeRef = useRef(scopeKey);
  const scopeChanged = prevScopeRef.current !== scopeKey;
  useEffect(() => {
    prevScopeRef.current = scopeKey;
  }, [scopeKey]);

  const listQuery = useQuery({
    queryKey: adminAssetsMaintenanceQueryKeys.list(scope, {
      branchId: branchFilter,
      status: statusFilter,
      priority: priorityFilter,
      maintenanceType: typeFilter,
      search: debouncedSearch.trim(),
      page: page + 1,
      limit: pageSize,
    }),
    queryFn: () =>
      fetchAdminAssetsMaintenanceLogs({
        branchId: effectiveBranchId,
        status: statusFilter,
        priority: priorityFilter,
        maintenanceType: typeFilter,
        search: debouncedSearch.trim() || undefined,
        page: page + 1,
        limit: pageSize,
      }),
    placeholderData: (previousData) => (scopeChanged ? undefined : previousData),
  });

  const kpisQuery = useQuery({
    queryKey: adminAssetsMaintenanceQueryKeys.kpis(scope, branchFilter),
    queryFn: () => fetchAdminAssetsMaintenanceKpis(effectiveBranchId),
    placeholderData: (previousData) => (scopeChanged ? undefined : previousData),
  });

  const availableBranches = useMemo(
    () => (branches ?? []).map((b) => ({ id: b.id, name: b.name })),
    [branches],
  );

  const hasActiveFilters =
    branchFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    priorityFilter !== 'ALL' ||
    typeFilter !== 'ALL' ||
    searchQuery.trim().length > 0;

  const resetFilters = () => {
    setBranchFilter(contextBranchId);
    setStatusFilter('ALL');
    setPriorityFilter('ALL');
    setTypeFilter('ALL');
    setSearchQuery('');
    setDebouncedSearch('');
    setPage(0);
  };

  return {
    items: listQuery.data?.items ?? [],
    totalRows: listQuery.data?.meta.total ?? 0,
    kpis: kpisQuery.data ?? null,
    isLoading: listQuery.isPending || kpisQuery.isPending,
    isError: listQuery.isError || kpisQuery.isError,
    refetch: () => Promise.all([listQuery.refetch(), kpisQuery.refetch()]),
    branchFilter,
    setBranchFilter: (value: string) => { setBranchFilter(value); setPage(0); },
    statusFilter,
    setStatusFilter: (value: string) => { setStatusFilter(value); setPage(0); },
    priorityFilter,
    setPriorityFilter: (value: string) => { setPriorityFilter(value); setPage(0); },
    typeFilter,
    setTypeFilter: (value: string) => { setTypeFilter(value); setPage(0); },
    searchQuery,
    setSearchQuery,
    page,
    setPage,
    pageSize,
    setPageSize: (value: number) => { setPageSize(value); setPage(0); },
    availableBranches,
    hasActiveFilters,
    resetFilters,
  };
}
