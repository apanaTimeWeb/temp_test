// FLOW: Controller -> Service -> Repository
import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { SUPERADMIN_USERS_ROLES_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-constants/superadmin-users-roles-permissions-constants.js';
import {
  SuperadminUsersRoleCreateSchema,
  SuperadminUsersRolePermissionUpdateSchema,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-dto/superadmin-users-roles-permissions-role-create-request.dto.js';

export interface RoleDefinitionRecord {
  readonly roleKey: string;
  readonly name: string;
  readonly description: string;
  readonly permissions: Record<string, Record<string, boolean>>;
  readonly updatedAt: string;
}

/**
 * superadmin-users-roles-permissions-role-create.service implementation.
 */
@Injectable()
export class SuperadminUsersRolesPermissionsRoleCreateService {
  private readonly roles = new Map<string, RoleDefinitionRecord>();

  seed(roles: readonly RoleDefinitionRecord[]): void {
    this.roles.clear();
    for (const r of roles) this.roles.set(r.roleKey, r);
  }

  private assertAuth(actor: { actorId: string; roleId: string; permissions: readonly string[] }, perm: string) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes(perm)) {
      throw new ForbiddenException('USERS.ROLES.FORBIDDEN');
    }
  }

  list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    this.assertAuth(actor, SUPERADMIN_USERS_ROLES_PERMISSIONS.VIEW);
    return { total: this.roles.size, items: Array.from(this.roles.values()) };
  }

  create(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    this.assertAuth(actor, SUPERADMIN_USERS_ROLES_PERMISSIONS.CREATE);
    const parsed = SuperadminUsersRoleCreateSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const roleKey = parsed.data.name.toUpperCase().replace(/[^A-Z0-9]+/g, '_');
    const record: RoleDefinitionRecord = {
      roleKey,
      name: parsed.data.name,
      description: parsed.data.description,
      permissions: {},
      updatedAt: new Date().toISOString(),
    };
    this.roles.set(roleKey, record);
    return record;
  }

  updatePermissions(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    this.assertAuth(actor, SUPERADMIN_USERS_ROLES_PERMISSIONS.UPDATE);
    const parsed = SuperadminUsersRolePermissionUpdateSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const existing = this.roles.get(parsed.data.roleKey);
    if (!existing) throw new BadRequestException(`USERS.ROLES.NOT_FOUND:${parsed.data.roleKey}`);
    const updated: RoleDefinitionRecord = {
      ...existing,
      permissions: parsed.data.permissions,
      updatedAt: new Date().toISOString(),
    };
    this.roles.set(existing.roleKey, updated);
    return updated;
  }
}
