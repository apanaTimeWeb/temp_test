'use client';
// RESPONSIBILITY: Own state and business logic for Roles, Permissions & User Account Security (Module 04).
import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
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

interface UseRolesPermissionsInitialData {
  roles?: RoleDefinition[];
  userAccounts?: UserSecurityAccount[];
}

export function useSuperadminRolesPermissions(initialData?: UseRolesPermissionsInitialData) {
  const [roles, setRoles] = useState<RoleDefinition[]>(() => initialData?.roles ?? []);
  const [isLoading, setIsLoading] = useState(!initialData?.roles);
  const [isError, setIsError] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [roleCategoryFilter, setRoleCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const idempotencyKeysRef = useRef<Record<string, string>>({});

  const getKey = useCallback((intent: string) => {
    if (!idempotencyKeysRef.current[intent]) idempotencyKeysRef.current[intent] = createIdempotencyKey();
    return idempotencyKeysRef.current[intent];
  }, []);

  const loadRoles = useCallback(async (isMounted?: () => boolean) => {
    setIsLoading(true); setIsError(false); setErrorMessage(null);
    try {
      const res = await fetchRolesAndPermissions();
      if (isMounted && !isMounted()) return;
      if (!res.success) {
        const msg = res.message || 'Failed to load roles and permissions';
        setIsError(true); setErrorMessage(msg);
        toast.error(msg, { id: 'superadmin:superadmin_users:roles_permissions:load_error' });
        return;
      }
      const items = extractSuperadminArray(res);
      if (items) setRoles(normalizeRolesResponse(items));
    } catch (err) {
      if (isMounted && !isMounted()) return;
      const msg = err instanceof Error ? err.message : 'Failed to load roles and permissions';
      setIsError(true); setErrorMessage(msg);
      toast.error(msg, { id: 'superadmin:superadmin_users:roles_permissions:load_error' });
    } finally {
      if (!isMounted || isMounted()) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialData?.roles) return;
    let active = true;
    void loadRoles(() => active);
    return () => { active = false; };
  }, [initialData?.roles, loadRoles]);

  const security = useSuperadminUserAccountsSecurity(initialData?.userAccounts ?? []);

  const createRole = useCallback((data: { name: string; roleCategory: RoleCategory; description: string; scope: RoleDefinition['scope']; baseTemplateRoleId?: string; }): { success: boolean; error?: string; role?: RoleDefinition } => {
    const isDup = roles.some((r) => r.name.trim().toLowerCase() === data.name.trim().toLowerCase());
    if (isDup) return { success: false, error: `Role with name "${data.name}" already exists.` };
    const newRole = buildNewRoleDefinition(roles, data);
    setRoles((prev) => [...prev, newRole]);
    syncRoleMutation(
      createRoleApi({
        name: newRole.name.slice(0, 50),
        description: (newRole.description.length >= 5 ? newRole.description : `${newRole.name} custom role`).slice(0, 200),
        ...(data.baseTemplateRoleId ? { baseRoleKey: data.baseTemplateRoleId } : {}),
      }, getKey(`create:${newRole.name}`)),
      () => setRoles((prev) => prev.filter((r) => r.id !== newRole.id)),
      'Failed to create role on server',
      'superadmin:superadmin_users:roles_permissions:create_error',
    );
    return { success: true, role: newRole };
  }, [getKey, roles]);

  const duplicateRole = useCallback((sourceRoleId: string, newRoleName: string): { success: boolean; error?: string; role?: RoleDefinition } => {
    const source = roles.find((r) => r.id === sourceRoleId);
    if (!source) return { success: false, error: 'Source role not found.' };
    if (roles.some((r) => r.name.toLowerCase() === newRoleName.trim().toLowerCase())) return { success: false, error: `Role "${newRoleName.trim()}" already exists. Choose a different name.` };
    const cloned = buildClonedRoleDefinition(source, newRoleName);
    setRoles((prev) => [...prev, cloned]);
    syncRoleMutation(
      createRoleApi({ name: cloned.name.slice(0, 50), description: cloned.description.slice(0, 200), baseRoleKey: sourceRoleId }, getKey(`dup:${sourceRoleId}:${cloned.name}`)),
      () => setRoles((prev) => prev.filter((r) => r.id !== cloned.id)),
      'Failed to duplicate role on server',
      'superadmin:superadmin_users:roles_permissions:duplicate_error',
    );
    return { success: true, role: cloned };
  }, [getKey, roles]);

  const updateRolePermissions = useCallback((roleId: string, updatedPermissions: ModulePermissionMatrix) => {
    const previousRoles = roles;
    setRoles((prev) => prev.map((r) => (
      r.id === roleId ? { ...r, permissions: updatedPermissions, updatedAt: new Date().toISOString().slice(0, 10) } : r
    )));
    syncRoleMutation(
      updateRoleMatrix({ roleKey: roleId, permissions: updatedPermissions }, getKey(`matrix:${roleId}`)),
      () => setRoles(previousRoles),
      'Failed to save role permissions',
      'superadmin:superadmin_users:roles_permissions:matrix_error',
    );
  }, [getKey, roles]);

  const deleteCustomRole = useCallback((roleId: string): { success: boolean; error?: string } => {
    const target = roles.find((r) => r.id === roleId);
    if (!target) return { success: false, error: 'Role not found.' };
    if (target.isSystemRole) return { success: false, error: 'System roles cannot be deleted.' };
    if (target.userCount > 0) return { success: false, error: `Cannot delete role with ${target.userCount} assigned active users. Reassign users first.` };
    const previousRoles = roles;
    setRoles((prev) => prev.filter((r) => r.id !== roleId));
    syncRoleMutation(
      deleteRoleApi(roleId, getKey(`delete:${roleId}`)),
      () => setRoles(previousRoles),
      'Failed to delete role on server',
      'superadmin:superadmin_users:roles_permissions:delete_error',
    );
    return { success: true };
  }, [getKey, roles]);

  const filteredRoles = useMemo(() => roles.filter((r) => {
    const matchCat = roleCategoryFilter === 'all' || r.roleCategory === roleCategoryFilter;
    const matchSearch = !searchQuery.trim() || r.name.toLowerCase().includes(searchQuery.toLowerCase()) || r.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  }), [roles, roleCategoryFilter, searchQuery]);

  return {
    roles, filteredRoles, isLoading, isError, errorMessage, refetch: () => loadRoles(),
    roleCategoryFilter, setRoleCategoryFilter, searchQuery, setSearchQuery,
    createRole, duplicateRole, updateRolePermissions, deleteCustomRole, ...security,
  };
}
