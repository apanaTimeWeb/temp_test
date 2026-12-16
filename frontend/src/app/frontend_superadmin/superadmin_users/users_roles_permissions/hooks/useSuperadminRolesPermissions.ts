'use client';
// RESPONSIBILITY: Own state and business logic for Roles, Permissions & User Account Security (Module 04) using TanStack Query v5.

import { useState, useCallback, useMemo, useEffect, useRef, useContext } from 'react';
import {
  QueryClient,
  QueryClientContext,
  keepPreviousData,
  useMutation,
  useQuery,
} from '@tanstack/react-query';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { SUPERADMIN_USERS_ROLES_PERMISSIONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/api/superadmin_users_roles_permissions.query_keys';
import {
  fetchRolesAndPermissions,
  createRole as createRoleApi,
  updateRoleMatrix,
  deleteRole as deleteRoleApi,
} from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/api/superadmin_users_roles_permissions.api';
import type { RoleDefinition, RoleCategory, ModulePermissionMatrix, UserSecurityAccount } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/types/SuperadminRolesPermissionsManagementTypes';
import {
  buildClonedRoleDefinition,
  buildNewRoleDefinition,
  normalizeRolesResponse,
  syncRoleMutation,
} from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/utils/SuperadminRolesPermissionsHelpers';
import { useSuperadminUserAccountsSecurity } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/hooks/useSuperadminUserAccountsSecurity';

const FALLBACK_QUERY_CLIENT = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});

interface UseRolesPermissionsInitialData {
  roles?: RoleDefinition[];
  userAccounts?: UserSecurityAccount[];
}

export interface RolesKpiSummary {
  totalRoles: number;
  platformRoles: number;
  tenantRoles: number;
}

function extractRolesPage(res: unknown): {
  items: RoleDefinition[];
  total: number;
  summary?: RolesKpiSummary;
} {
  const payload =
    res && typeof res === 'object' && 'data' in res && (res as { data?: unknown }).data
      ? (res as { data: unknown }).data
      : res;
  const rawItems = extractSuperadminArray(res) ?? [];
  const items = normalizeRolesResponse(rawItems);
  let total = items.length;
  let summary: RolesKpiSummary | undefined;
  if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
    const obj = payload as Record<string, unknown>;
    if (typeof obj.total === 'number') total = obj.total;
    if (obj.summary && typeof obj.summary === 'object') {
      const s = obj.summary as Record<string, unknown>;
      summary = {
        totalRoles: Number(s.totalRoles ?? total),
        platformRoles: Number(s.platformRoles ?? 0),
        tenantRoles: Number(s.tenantRoles ?? 0),
      };
    }
  }
  return { items, total, summary };
}

export function useSuperadminRolesPermissions(initialData?: UseRolesPermissionsInitialData) {
  const hostQueryClient = useContext(QueryClientContext);
  const queryClient = hostQueryClient ?? FALLBACK_QUERY_CLIENT;
  const isInitialSeeded = Boolean(initialData?.roles);

  const [roles, setRoles] = useState<RoleDefinition[]>(() => initialData?.roles ?? []);
  const [roleCategoryFilter, setRoleCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [rolesPage, setRolesPage] = useState(0);
  const [rolesPageSize, setRolesPageSize] = useState(10);
  const [totalRolesCount, setTotalRolesCount] = useState(initialData?.roles?.length ?? 0);
  const [rolesSummary, setRolesSummary] = useState<RolesKpiSummary | undefined>(undefined);
  const idempotencyKeysRef = useRef<Record<string, string>>({});

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const queryFilters = {
    search: debouncedSearch,
    roleCategory: roleCategoryFilter,
    page: rolesPage + 1,
    limit: rolesPageSize,
  } as const;

  const rolesQuery = useQuery(
    {
      queryKey: SUPERADMIN_USERS_ROLES_PERMISSIONS_QUERY_KEYS.list(queryFilters),
      enabled: !isInitialSeeded,
      placeholderData: keepPreviousData,
      queryFn: async () => {
        const res = await fetchRolesAndPermissions(queryFilters);
        if (!res.success) {
          throw new Error(res.message || 'Failed to load roles and permissions');
        }
        return extractRolesPage(res);
      },
    },
    queryClient,
  );

  useEffect(() => {
    if (isInitialSeeded || !rolesQuery.data) return;
    setRoles(rolesQuery.data.items);
    setTotalRolesCount(rolesQuery.data.total);
    if (rolesQuery.data.summary) {
      setRolesSummary(rolesQuery.data.summary);
    }
  }, [isInitialSeeded, rolesQuery.data]);

  useEffect(() => {
    if (rolesQuery.isError && rolesQuery.error) {
      const msg = rolesQuery.error instanceof Error ? rolesQuery.error.message : 'Failed to load roles and permissions';
      toast.error(msg, { id: 'superadmin:superadmin_users:roles_permissions:load_error' });
    }
  }, [rolesQuery.isError, rolesQuery.error]);

  const getKey = useCallback((intent: string) => {
    if (!idempotencyKeysRef.current[intent]) idempotencyKeysRef.current[intent] = createIdempotencyKey();
    return idempotencyKeysRef.current[intent];
  }, []);

  const invalidateRoles = useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: SUPERADMIN_USERS_ROLES_PERMISSIONS_QUERY_KEYS.lists(),
    });
  }, [queryClient]);

  const createMutation = useMutation(
    {
      mutationFn: async (vars: { payload: Record<string, unknown>; key: string }) =>
        createRoleApi(vars.payload, vars.key),
    },
    queryClient,
  );

  const matrixMutation = useMutation(
    {
      mutationFn: async (vars: { payload: Record<string, unknown>; key: string }) =>
        updateRoleMatrix(vars.payload, vars.key),
    },
    queryClient,
  );

  const deleteMutation = useMutation(
    {
      mutationFn: async (vars: { roleKey: string; key: string }) =>
        deleteRoleApi(vars.roleKey, vars.key),
    },
    queryClient,
  );

  const security = useSuperadminUserAccountsSecurity(initialData?.userAccounts ?? []);

  const createRole = useCallback((data: {
    name: string;
    roleCategory: RoleCategory;
    description: string;
    scope: RoleDefinition['scope'];
    baseTemplateRoleId?: string;
  }): { success: boolean; error?: string; role?: RoleDefinition } => {
    const isDup = roles.some((r) => r.name.trim().toLowerCase() === data.name.trim().toLowerCase());
    if (isDup) return { success: false, error: `Role with name "${data.name}" already exists.` };
    const newRole = buildNewRoleDefinition(roles, data);
    setRoles((prev) => [...prev, newRole]);
    syncRoleMutation(
      createMutation
        .mutateAsync({
          payload: {
            name: newRole.name.slice(0, 50),
            roleCategory: newRole.roleCategory,
            scope: newRole.scope,
            description: (newRole.description.length >= 5 ? newRole.description : `${newRole.name} custom role`).slice(0, 200),
            ...(data.baseTemplateRoleId ? { baseRoleKey: data.baseTemplateRoleId } : {}),
          },
          key: getKey(`create:${newRole.name}`),
        })
        .then((res) => {
          if (res.success) invalidateRoles();
          return res;
        }),
      () => setRoles((prev) => prev.filter((r) => r.id !== newRole.id)),
      'Failed to create role on server',
      'superadmin:superadmin_users:roles_permissions:create_error',
    );
    return { success: true, role: newRole };
  }, [createMutation, getKey, invalidateRoles, roles]);

  const duplicateRole = useCallback((sourceRoleId: string, newRoleName: string): { success: boolean; error?: string; role?: RoleDefinition } => {
    const source = roles.find((r) => r.id === sourceRoleId);
    if (!source) return { success: false, error: 'Source role not found.' };
    if (roles.some((r) => r.name.toLowerCase() === newRoleName.trim().toLowerCase())) {
      return { success: false, error: `Role "${newRoleName.trim()}" already exists. Choose a different name.` };
    }
    const cloned = buildClonedRoleDefinition(source, newRoleName);
    setRoles((prev) => [...prev, cloned]);
    syncRoleMutation(
      createMutation
        .mutateAsync({
          payload: {
            name: cloned.name.slice(0, 50),
            roleCategory: cloned.roleCategory,
            scope: cloned.scope,
            description: cloned.description.slice(0, 200),
            baseRoleKey: sourceRoleId,
          },
          key: getKey(`dup:${sourceRoleId}:${cloned.name}`),
        })
        .then((res) => {
          if (res.success) invalidateRoles();
          return res;
        }),
      () => setRoles((prev) => prev.filter((r) => r.id !== cloned.id)),
      'Failed to duplicate role on server',
      'superadmin:superadmin_users:roles_permissions:duplicate_error',
    );
    return { success: true, role: cloned };
  }, [createMutation, getKey, invalidateRoles, roles]);

  const updateRolePermissions = useCallback((roleId: string, updatedPermissions: ModulePermissionMatrix) => {
    const previousRoles = roles;
    setRoles((prev) => prev.map((r) => (
      r.id === roleId ? { ...r, permissions: updatedPermissions, updatedAt: new Date().toISOString().slice(0, 10) } : r
    )));
    syncRoleMutation(
      matrixMutation
        .mutateAsync({
          payload: { roleKey: roleId, permissions: updatedPermissions },
          key: getKey(`matrix:${roleId}`),
        })
        .then((res) => {
          if (res.success) invalidateRoles();
          return res;
        }),
      () => setRoles(previousRoles),
      'Failed to save role permissions',
      'superadmin:superadmin_users:roles_permissions:matrix_error',
    );
  }, [getKey, invalidateRoles, matrixMutation, roles]);

  const deleteCustomRole = useCallback((roleId: string): { success: boolean; error?: string } => {
    const target = roles.find((r) => r.id === roleId);
    if (!target) return { success: false, error: 'Role not found.' };
    if (target.isSystemRole) return { success: false, error: 'System roles cannot be deleted.' };
    if (target.userCount > 0) {
      return { success: false, error: `Cannot delete role with ${target.userCount} assigned active users. Reassign users first.` };
    }
    const previousRoles = roles;
    setRoles((prev) => prev.filter((r) => r.id !== roleId));
    syncRoleMutation(
      deleteMutation
        .mutateAsync({ roleKey: roleId, key: getKey(`delete:${roleId}`) })
        .then((res) => {
          if (res.success) invalidateRoles();
          return res;
        }),
      () => setRoles(previousRoles),
      'Failed to delete role on server',
      'superadmin:superadmin_users:roles_permissions:delete_error',
    );
    return { success: true };
  }, [deleteMutation, getKey, invalidateRoles, roles]);

  const filteredRoles = useMemo(() => roles.filter((r) => {
    const matchCat = roleCategoryFilter === 'all' || r.roleCategory === roleCategoryFilter;
    const matchSearch =
      !searchQuery.trim() ||
      r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  }), [roles, roleCategoryFilter, searchQuery]);

  const refetch = useCallback(async () => {
    await Promise.all([rolesQuery.refetch(), security.refetchUserAccounts()]);
  }, [rolesQuery, security]);

  return {
    roles,
    filteredRoles,
    rolesPage,
    setRolesPage,
    rolesPageSize,
    setRolesPageSize,
    totalRolesCount,
    rolesSummary,
    isLoading: isInitialSeeded ? false : rolesQuery.isLoading,
    isFetching: rolesQuery.isFetching,
    isError: isInitialSeeded ? false : rolesQuery.isError,
    errorMessage: rolesQuery.error instanceof Error ? rolesQuery.error.message : null,
    refetch,
    roleCategoryFilter,
    setRoleCategoryFilter,
    searchQuery,
    setSearchQuery,
    createRole,
    duplicateRole,
    updateRolePermissions,
    deleteCustomRole,
    ...security,
  };
}
