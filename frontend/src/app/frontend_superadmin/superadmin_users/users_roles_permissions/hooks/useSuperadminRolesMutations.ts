'use client';
// RESPONSIBILITY: Own role create/duplicate/matrix/delete mutations with retry-safe Idempotency-Key (<=150 lines).

import { useCallback, useRef, type Dispatch, type SetStateAction } from 'react';
import { type QueryClient, useMutation } from '@tanstack/react-query';
import { createIdempotencyKey } from '@/lib/api';
import { SUPERADMIN_USERS_ROLES_PERMISSIONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/api/superadmin_users_roles_permissions.query_keys';
import {
  createRole as createRoleApi, deleteRole as deleteRoleApi, updateRoleMatrix,
} from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/api/superadmin_users_roles_permissions.api';
import type { ModulePermissionMatrix, RoleCategory, RoleDefinition } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/types/SuperadminRolesPermissionsManagementTypes';
import {
  buildClonedRoleDefinition, buildNewRoleDefinition, syncRoleMutation,
} from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/utils/SuperadminRolesPermissionsHelpers';

interface UseSuperadminRolesMutationsParams {
  queryClient: QueryClient;
  roles: RoleDefinition[];
  setRoles: Dispatch<SetStateAction<RoleDefinition[]>>;
}

export function useSuperadminRolesMutations({ queryClient, roles, setRoles }: UseSuperadminRolesMutationsParams) {
  const keysRef = useRef<Record<string, string>>({});
  const getKey = useCallback((intent: string) => (keysRef.current[intent] ??= createIdempotencyKey()), []);
  const clearKey = useCallback((intent: string) => { delete keysRef.current[intent]; }, []);
  const invalidateRoles = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: SUPERADMIN_USERS_ROLES_PERMISSIONS_QUERY_KEYS.all });
  }, [queryClient]);

  const createMutation = useMutation({ mutationFn: (v: { payload: Record<string, unknown>; key: string }) => createRoleApi(v.payload, v.key) }, queryClient);
  const matrixMutation = useMutation({ mutationFn: (v: { payload: Record<string, unknown>; key: string }) => updateRoleMatrix(v.payload, v.key) }, queryClient);
  const deleteMutation = useMutation({ mutationFn: (v: { roleKey: string; key: string }) => deleteRoleApi(v.roleKey, v.key) }, queryClient);

  const createRole = useCallback((data: {
    name: string; roleCategory: RoleCategory; description: string; scope: RoleDefinition['scope']; baseTemplateRoleId?: string;
  }): { success: boolean; error?: string; role?: RoleDefinition } => {
    if (roles.some((r) => r.name.trim().toLowerCase() === data.name.trim().toLowerCase())) {
      return { success: false, error: `Role with name "${data.name}" already exists.` };
    }
    const newRole = buildNewRoleDefinition(roles, data);
    const intent = `create:${newRole.name}`;
    setRoles((prev) => [...prev, newRole]);
    syncRoleMutation(
      createMutation.mutateAsync({
        payload: {
          name: newRole.name.slice(0, 50), roleCategory: newRole.roleCategory, scope: newRole.scope,
          description: (newRole.description.length >= 5 ? newRole.description : `${newRole.name} custom role`).slice(0, 200),
          ...(data.baseTemplateRoleId ? { baseRoleKey: data.baseTemplateRoleId } : {}),
        },
        key: getKey(intent),
      }).then((res) => { if (res.success) { clearKey(intent); invalidateRoles(); } return res; }),
      () => setRoles((prev) => prev.filter((r) => r.id !== newRole.id)),
      'Failed to create role on server', 'superadmin:superadmin_users:roles_permissions:create_error',
    );
    return { success: true, role: newRole };
  }, [clearKey, createMutation, getKey, invalidateRoles, roles, setRoles]);

  const duplicateRole = useCallback((sourceRoleId: string, newRoleName: string): { success: boolean; error?: string; role?: RoleDefinition } => {
    const source = roles.find((r) => r.id === sourceRoleId);
    if (!source) return { success: false, error: 'Source role not found.' };
    if (roles.some((r) => r.name.toLowerCase() === newRoleName.trim().toLowerCase())) {
      return { success: false, error: `Role "${newRoleName.trim()}" already exists. Choose a different name.` };
    }
    const cloned = buildClonedRoleDefinition(source, newRoleName);
    const intent = `dup:${sourceRoleId}:${cloned.name}`;
    setRoles((prev) => [...prev, cloned]);
    syncRoleMutation(
      createMutation.mutateAsync({
        payload: { name: cloned.name.slice(0, 50), roleCategory: cloned.roleCategory, scope: cloned.scope, description: cloned.description.slice(0, 200), baseRoleKey: sourceRoleId },
        key: getKey(intent),
      }).then((res) => { if (res.success) { clearKey(intent); invalidateRoles(); } return res; }),
      () => setRoles((prev) => prev.filter((r) => r.id !== cloned.id)),
      'Failed to duplicate role on server', 'superadmin:superadmin_users:roles_permissions:duplicate_error',
    );
    return { success: true, role: cloned };
  }, [clearKey, createMutation, getKey, invalidateRoles, roles, setRoles]);

  const updateRolePermissions = useCallback((roleId: string, updatedPermissions: ModulePermissionMatrix) => {
    const previousRoles = roles;
    const intent = `matrix:${roleId}`;
    setRoles((prev) => prev.map((r) => (r.id === roleId ? { ...r, permissions: updatedPermissions, updatedAt: new Date().toISOString().slice(0, 10) } : r)));
    syncRoleMutation(
      matrixMutation.mutateAsync({ payload: { roleKey: roleId, permissions: updatedPermissions }, key: getKey(intent) })
        .then((res) => { if (res.success) { clearKey(intent); invalidateRoles(); } return res; }),
      () => setRoles(previousRoles),
      'Failed to save role permissions', 'superadmin:superadmin_users:roles_permissions:matrix_error',
    );
  }, [clearKey, getKey, invalidateRoles, matrixMutation, roles, setRoles]);

  const deleteCustomRole = useCallback((roleId: string): { success: boolean; error?: string } => {
    const target = roles.find((r) => r.id === roleId);
    if (!target) return { success: false, error: 'Role not found.' };
    if (target.isSystemRole) return { success: false, error: 'System roles cannot be deleted.' };
    if (target.userCount > 0) return { success: false, error: `Cannot delete role with ${target.userCount} assigned active users. Reassign users first.` };
    const previousRoles = roles;
    const intent = `delete:${roleId}`;
    setRoles((prev) => prev.filter((r) => r.id !== roleId));
    syncRoleMutation(
      deleteMutation.mutateAsync({ roleKey: roleId, key: getKey(intent) })
        .then((res) => { if (res.success) { clearKey(intent); invalidateRoles(); } return res; }),
      () => setRoles(previousRoles),
      'Failed to delete role on server', 'superadmin:superadmin_users:roles_permissions:delete_error',
    );
    return { success: true };
  }, [clearKey, deleteMutation, getKey, invalidateRoles, roles, setRoles]);

  return { createRole, duplicateRole, updateRolePermissions, deleteCustomRole };
}
