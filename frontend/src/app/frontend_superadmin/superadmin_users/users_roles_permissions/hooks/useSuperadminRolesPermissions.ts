'use client';
// RESPONSIBILITY: Own state and business logic for Roles, Permissions & User Account Security (Module 04).
import { useState, useCallback, useMemo, useEffect } from 'react';
import { toast } from 'sonner';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import {
  fetchRolesAndPermissions,
  createRole as createRoleApi,
  updateRoleMatrix,
  deleteRole as deleteRoleApi,
} from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/api/superadmin_users_roles_permissions.api';
import type {
  RoleDefinition,
  RoleCategory,
  ModulePermissionMatrix,
} from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/types/SuperadminRolesPermissionsManagementTypes';
import {
  INITIAL_ROLES,
} from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/constants/SuperadminRolesPermissionsData';
import {
  buildClonedRoleDefinition,
  buildNewRoleDefinition,
  normalizeRolesResponse,
} from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/utils/SuperadminRolesPermissionsHelpers';
import { useSuperadminUserAccountsSecurity } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/hooks/useSuperadminUserAccountsSecurity';

export function useSuperadminRolesPermissions() {
  const [roles, setRoles] = useState<RoleDefinition[]>(() =>
    isFrontendDemoModeEnabled() ? INITIAL_ROLES : [],
  );
  const [roleCategoryFilter, setRoleCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let active = true;
    void fetchRolesAndPermissions().then((res) => {
      const items = extractSuperadminArray(res);
      if (active && items) setRoles(normalizeRolesResponse(items));
    }).catch(() => undefined);
    return () => { active = false; };
  }, []);

  const security = useSuperadminUserAccountsSecurity();

  const createRole = useCallback((data: {
    name: string;
    roleCategory: RoleCategory;
    description: string;
    scope: RoleDefinition['scope'];
    baseTemplateRoleId?: string;
  }): { success: boolean; error?: string; role?: RoleDefinition } => {
    if (roles.some((r) => r.name.trim().toLowerCase() === data.name.trim().toLowerCase())) {
      return { success: false, error: `Role with name "${data.name}" already exists.` };
    }
    const newRole = buildNewRoleDefinition(roles, data);
    setRoles((prev) => [...prev, newRole]);
    void createRoleApi({
      name: newRole.name.slice(0, 50),
      description: (newRole.description.length >= 5 ? newRole.description : `${newRole.name} custom role`).slice(0, 200),
      ...(data.baseTemplateRoleId ? { baseRoleKey: data.baseTemplateRoleId } : {}),
    }).catch((err) => {
      setRoles((prev) => prev.filter((r) => r.id !== newRole.id));
      toast.error(err instanceof Error ? err.message : 'Failed to create role on server', { id: 'superadmin:superadmin_users:roles_permissions:create_error' });
    });
    return { success: true, role: newRole };
  }, [roles]);

  const duplicateRole = useCallback((sourceRoleId: string, newRoleName: string): { success: boolean; error?: string; role?: RoleDefinition } => {
    const source = roles.find((r) => r.id === sourceRoleId);
    if (!source) return { success: false, error: 'Source role not found.' };
    if (roles.some((r) => r.name.toLowerCase() === newRoleName.trim().toLowerCase())) {
      return { success: false, error: `Role "${newRoleName.trim()}" already exists. Choose a different name.` };
    }
    const cloned = buildClonedRoleDefinition(source, newRoleName);
    setRoles((prev) => [...prev, cloned]);
    void createRoleApi({
      name: cloned.name.slice(0, 50),
      description: cloned.description.slice(0, 200),
      baseRoleKey: sourceRoleId,
    }).catch((err) => {
      setRoles((prev) => prev.filter((r) => r.id !== cloned.id));
      toast.error(err instanceof Error ? err.message : 'Failed to duplicate role on server', { id: 'superadmin:superadmin_users:roles_permissions:duplicate_error' });
    });
    return { success: true, role: cloned };
  }, [roles]);

  const updateRolePermissions = useCallback((roleId: string, updatedPermissions: ModulePermissionMatrix) => {
    setRoles((prev) => prev.map((r) => (
      r.id === roleId ? { ...r, permissions: updatedPermissions, updatedAt: new Date().toISOString().slice(0, 10) } : r
    )));
    void updateRoleMatrix({ roleKey: roleId, permissions: updatedPermissions }).catch((err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to save role permissions', { id: 'superadmin:superadmin_users:roles_permissions:matrix_error' });
    });
  }, []);

  const deleteCustomRole = useCallback((roleId: string): { success: boolean; error?: string } => {
    const target = roles.find((r) => r.id === roleId);
    if (!target) return { success: false, error: 'Role not found.' };
    if (target.isSystemRole) return { success: false, error: 'System roles cannot be deleted.' };
    if (target.userCount > 0) return { success: false, error: `Cannot delete role with ${target.userCount} assigned active users. Reassign users first.` };

    setRoles((prev) => prev.filter((r) => r.id !== roleId));
    void deleteRoleApi(roleId).catch((err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to delete role on server', { id: 'superadmin:superadmin_users:roles_permissions:delete_error' });
    });
    return { success: true };
  }, [roles]);

  const filteredRoles = useMemo(() => roles.filter((r) => {
    const matchCat = roleCategoryFilter === 'all' || r.roleCategory === roleCategoryFilter;
    const matchSearch = !searchQuery.trim()
      || r.name.toLowerCase().includes(searchQuery.toLowerCase())
      || r.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  }), [roles, roleCategoryFilter, searchQuery]);

  return {
    roles,
    filteredRoles,
    userAccounts: security.userAccounts,
    roleCategoryFilter,
    setRoleCategoryFilter,
    searchQuery,
    setSearchQuery,
    createRole,
    duplicateRole,
    updateRolePermissions,
    deleteCustomRole,
    toggleAccountLock: security.toggleAccountLock,
    triggerPasswordReset: security.triggerPasswordReset,
    resetMfa: security.resetMfa,
    revokeSession: security.revokeSession,
    revokeAllSessions: security.revokeAllSessions,
    grantTemporaryPermission: security.grantTemporaryPermission,
  };
}
