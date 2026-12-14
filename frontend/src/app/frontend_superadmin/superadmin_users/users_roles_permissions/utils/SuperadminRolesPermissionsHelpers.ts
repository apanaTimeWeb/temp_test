import { toast } from 'sonner';
import type {
  ModulePermissionMatrix,
  RoleCategory,
  RoleDefinition,
} from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/types/SuperadminRolesPermissionsManagementTypes';
import {
  createEmptyPermissionMatrix,
} from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/constants/SuperadminRolesPermissionsMetadata';

export function normalizeRolesResponse(items: unknown[]): RoleDefinition[] {
  return items.map((raw) => {
    const record = raw as Partial<RoleDefinition> & { roleKey?: string };
    return {
      ...(record as RoleDefinition),
      id: String(record.id ?? record.roleKey ?? ''),
    };
  });
}

export function buildNewRoleDefinition(
  roles: RoleDefinition[],
  data: {
    name: string;
    roleCategory: RoleCategory;
    description: string;
    scope: RoleDefinition['scope'];
    baseTemplateRoleId?: string;
  },
): RoleDefinition {
  let initialPermissions: ModulePermissionMatrix = createEmptyPermissionMatrix();
  if (data.baseTemplateRoleId) {
    const template = roles.find((r) => r.id === data.baseTemplateRoleId);
    if (template) {
      initialPermissions = JSON.parse(JSON.stringify(template.permissions)) as ModulePermissionMatrix;
    }
  }

  return {
    id: data.name.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_'),
    name: data.name.trim(),
    roleCategory: data.roleCategory,
    description: data.description.trim(),
    scope: data.scope,
    userCount: 0,
    isSystemRole: false,
    temporaryExpiryAllowed: true,
    permissions: initialPermissions,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

export function buildClonedRoleDefinition(source: RoleDefinition, newRoleName: string): RoleDefinition {
  const name = newRoleName.trim();
  return {
    ...source,
    id: name.toUpperCase().replace(/[^A-Z0-9]+/g, '_'),
    name,
    description: `Cloned from ${source.name}. ${source.description}`,
    isSystemRole: false,
    userCount: 0,
    permissions: JSON.parse(JSON.stringify(source.permissions)) as ModulePermissionMatrix,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

export function syncRoleMutation(
  action: Promise<{ success: boolean; message?: string }>,
  rollback: () => void,
  fallbackMsg: string,
  toastId: string,
): void {
  void action
    .then((res) => {
      if (!res.success) {
        rollback();
        toast.error(res.message || fallbackMsg, { id: toastId });
      }
    })
    .catch((err) => {
      rollback();
      toast.error(err instanceof Error ? err.message : fallbackMsg, { id: toastId });
    });
}
