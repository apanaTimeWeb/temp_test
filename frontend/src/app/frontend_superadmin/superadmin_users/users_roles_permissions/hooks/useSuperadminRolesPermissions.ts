'use client';
// RESPONSIBILITY: Own Roles & Permissions TanStack Query v5 state and delegate mutations cleanly (<=150 lines).

import { useState, useCallback, useMemo, useEffect, useContext } from 'react';
import { QueryClient, QueryClientContext, keepPreviousData, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { SUPERADMIN_USERS_ROLES_PERMISSIONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/api/superadmin_users_roles_permissions.query_keys';
import { fetchRolesAndPermissions } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/api/superadmin_users_roles_permissions.api';
import type { RoleDefinition, UserSecurityAccount } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/types/SuperadminRolesPermissionsManagementTypes';
import {
  extractRolesPage, readRolesSessionScope, type RolesKpiSummary,
} from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/utils/SuperadminRolesPermissionsPageExtractors';
import { useSuperadminRolesMutations } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/hooks/useSuperadminRolesMutations';
import { useSuperadminUserAccountsSecurity } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/hooks/useSuperadminUserAccountsSecurity';

export type { RolesKpiSummary };

const FALLBACK_QUERY_CLIENT = new QueryClient({ defaultOptions: { queries: { retry: false } } });

interface UseRolesPermissionsInitialData {
  roles?: RoleDefinition[];
  userAccounts?: UserSecurityAccount[];
}

export function useSuperadminRolesPermissions(initialData?: UseRolesPermissionsInitialData) {
  const hostQueryClient = useContext(QueryClientContext);
  const queryClient = hostQueryClient ?? FALLBACK_QUERY_CLIENT;
  const scope = useMemo(() => readRolesSessionScope(), []);
  const isInitialSeeded = Boolean(initialData?.roles);

  const [roles, setRoles] = useState<RoleDefinition[]>(() => initialData?.roles ?? []);
  const [roleCategoryFilter, setRoleCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [rolesPage, setRolesPage] = useState(0);
  const [rolesPageSize, setRolesPageSize] = useState(10);
  const [totalRolesCount, setTotalRolesCount] = useState(initialData?.roles?.length ?? 0);
  const [rolesSummary, setRolesSummary] = useState<RolesKpiSummary | undefined>(undefined);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const queryFilters = useMemo(
    () => ({ search: debouncedSearch, roleCategory: roleCategoryFilter, page: rolesPage + 1, limit: rolesPageSize }),
    [debouncedSearch, roleCategoryFilter, rolesPage, rolesPageSize],
  );

  const rolesQuery = useQuery(
    {
      queryKey: SUPERADMIN_USERS_ROLES_PERMISSIONS_QUERY_KEYS.scopedList(scope, queryFilters),
      enabled: !isInitialSeeded,
      placeholderData: keepPreviousData,
      queryFn: async () => {
        const res = await fetchRolesAndPermissions(queryFilters);
        if (!res.success) throw new Error(res.message || 'Failed to load roles and permissions');
        return extractRolesPage(res);
      },
    },
    queryClient,
  );

  useEffect(() => {
    if (isInitialSeeded || !rolesQuery.data) return;
    setRoles(rolesQuery.data.items);
    setTotalRolesCount(rolesQuery.data.total);
    if (rolesQuery.data.summary) setRolesSummary(rolesQuery.data.summary);
  }, [isInitialSeeded, rolesQuery.data]);

  useEffect(() => {
    if (rolesQuery.isError && rolesQuery.error) {
      toast.error('Failed to load roles and permissions', {
        id: 'superadmin:superadmin_users:roles_permissions:load_error',
      });
    }
  }, [rolesQuery.isError, rolesQuery.error]);

  const roleMutations = useSuperadminRolesMutations({ queryClient, roles, setRoles });
  const security = useSuperadminUserAccountsSecurity(initialData?.userAccounts ?? []);

  const filteredRoles = useMemo(() => roles.filter((r) => {
    const matchCat = roleCategoryFilter === 'all' || r.roleCategory === roleCategoryFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchSearch = !q || r.name.toLowerCase().includes(q) || r.description.toLowerCase().includes(q);
    return matchCat && matchSearch;
  }), [roles, roleCategoryFilter, searchQuery]);

  const refetch = useCallback(async () => {
    await Promise.all([rolesQuery.refetch(), security.refetchUserAccounts()]);
  }, [rolesQuery, security]);

  return {
    roles, filteredRoles, rolesPage, setRolesPage, rolesPageSize, setRolesPageSize,
    totalRolesCount, rolesSummary,
    isLoading: isInitialSeeded ? false : rolesQuery.isLoading,
    isFetching: rolesQuery.isFetching,
    isError: isInitialSeeded ? false : rolesQuery.isError,
    errorMessage: rolesQuery.error instanceof Error ? rolesQuery.error.message : null,
    refetch, roleCategoryFilter, setRoleCategoryFilter, searchQuery, setSearchQuery,
    ...roleMutations, ...security,
  };
}
