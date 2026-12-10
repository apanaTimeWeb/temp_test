// RESPONSIBILITY: Application service for users-roles-permissions (role create): orchestrates SuperadminUsersRolesPermissionsWriteRepository; owns no SQL (Rule 7).
// FLOW: SuperadminUsersRolesPermissionsCommandController | SuperadminUsersRolesPermissionsQueryController -> SuperadminUsersRolesPermissionsRoleCreateService -> SuperadminUsersRolesPermissionsWriteRepository

import { BadRequestException, Injectable, NotFoundException, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SUPERADMIN_USERS_ROLES_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-constants/superadmin-users-roles-permissions-constants.js';
import {
  SuperadminUsersRoleCreateSchema,
  SuperadminUsersRolePermissionUpdateSchema,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-dto/superadmin-users-roles-permissions-role-create-request.dto.js';
import {
  SuperadminUsersRolesPermissionsWriteRepository,
  type RoleDefinitionRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-repositories/superadmin-users-roles-permissions-write.repository.js';

export type { RoleDefinitionRecord };

/**
 * superadmin-users-roles-permissions-role-create.service implementation.
 */
@Injectable()
export class SuperadminUsersRolesPermissionsRoleCreateService {
  private readonly repo: SuperadminUsersRolesPermissionsWriteRepository;

  constructor(@Optional() repository?: SuperadminUsersRolesPermissionsWriteRepository) {
    this.repo = repository ?? new SuperadminUsersRolesPermissionsWriteRepository();
  }

  /**
   * @description Executes seed operation.
   * @returns Operation result.
   */
  seed(roles: readonly RoleDefinitionRecord[]): void {
    this.repo.seed(roles);
  }

  private assertAuth(actor: { actorId: string; roleId: string; permissions: readonly string[] }, perm: string) {
    assertSuperadminActor(actor, perm, 'USERS.ROLES.FORBIDDEN');
  }

  /**
   * @description Executes list operation.
   * @returns Promise resolving to the operation result.
   */
  async list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    this.assertAuth(actor, SUPERADMIN_USERS_ROLES_PERMISSIONS.VIEW);
    const items = await this.repo.findAllAsync();
    return { total: items.length, items };
  }

  /**
   * @description Executes create operation.
   * @returns Promise resolving to the operation result.
   */
  async create(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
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
    return this.repo.saveAsync(record);
  }

  /**
   * @description Executes updatePermissions operation.
   * @returns Promise resolving to the operation result.
   */
  async updatePermissions(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    this.assertAuth(actor, SUPERADMIN_USERS_ROLES_PERMISSIONS.UPDATE);
    const parsed = SuperadminUsersRolePermissionUpdateSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const existing = await this.repo.findByKeyAsync(parsed.data.roleKey);
    if (!existing) throw new BadRequestException(`USERS.ROLES.NOT_FOUND:${parsed.data.roleKey}`);
    const updated: RoleDefinitionRecord = {
      ...existing,
      permissions: parsed.data.permissions,
      updatedAt: new Date().toISOString(),
    };
    return this.repo.saveAsync(updated);
  }

  /**
   * @description Soft-deletes a custom role by roleKey.
   * @returns Promise resolving to deletion confirmation.
   */
  async deleteRole(actor: { actorId: string; roleId: string; permissions: readonly string[] }, roleKey: string) {
    this.assertAuth(actor, SUPERADMIN_USERS_ROLES_PERMISSIONS.UPDATE);
    const deleted = await this.repo.softDeleteAsync(roleKey);
    if (!deleted) throw new NotFoundException(`USERS.ROLES.NOT_FOUND:${roleKey}`);
    return { deleted: true, roleKey };
  }
}
