// RESPONSIBILITY: Application service for users-roles-permissions (role create): orchestrates SuperadminUsersRolesPermissionsWriteRepository; owns no SQL (Rule 7).
// FLOW: SuperadminUsersRolesPermissionsCommandController | SuperadminUsersRolesPermissionsQueryController -> SuperadminUsersRolesPermissionsRoleCreateService -> SuperadminUsersRolesPermissionsWriteRepository

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SUPERADMIN_USERS_ROLES_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-constants/superadmin-users-roles-permissions-constants.js';
import {
  SuperadminUsersRoleCreateSchema,
  SuperadminUsersRolePermissionUpdateSchema,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-dto/superadmin-users-roles-permissions-role-create-request.dto.js';
import {
  SuperadminUsersRolesPermissionsConflictException,
  SuperadminUsersRolesPermissionsNotFoundException,
  SuperadminUsersRolesPermissionsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-exceptions/superadmin-users-roles-permissions-exceptions.js';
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
   * @description Seeds role definitions for isolated tests.
   */
  seed(roles: readonly RoleDefinitionRecord[]): void {
    this.repo.seed(roles);
  }

  private assertAuth(actor: { actorId: string; roleId: string; permissions: readonly string[] }, perm: string) {
    assertSuperadminActor(actor, perm, 'USERS.ROLES.FORBIDDEN');
  }

  /**
   * @description Lists active role definitions (optionally formatted for RAG).
   */
  async list(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    format?: string,
  ) {
    this.assertAuth(actor, SUPERADMIN_USERS_ROLES_PERMISSIONS.VIEW);
    const items = await this.repo.findAllAsync();
    if (format === 'rag') {
      return {
        format: 'rag' as const,
        total: items.length,
        chunks: items.map((r) => ({
          id: `role:${r.roleKey}`,
          source: 'superadmin-users-roles-permissions',
          text: `Role ${r.name} (${r.roleKey}): ${r.description}`,
          metadata: { roleKey: r.roleKey, updatedAt: r.updatedAt },
        })),
      };
    }
    return { total: items.length, items };
  }

  /**
   * @description Creates a new custom role definition.
   */
  async create(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    this.assertAuth(actor, SUPERADMIN_USERS_ROLES_PERMISSIONS.CREATE);
    const parsed = SuperadminUsersRoleCreateSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminUsersRolesPermissionsValidationException(parsed.error.message);
    }
    const roleKey = parsed.data.name.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    if (!roleKey) {
      throw new SuperadminUsersRolesPermissionsValidationException('USERS.ROLES.INVALID_ROLE_NAME');
    }
    const existing = await this.repo.findByKeyAsync(roleKey);
    if (existing) {
      throw new SuperadminUsersRolesPermissionsConflictException(`USERS.ROLES.ALREADY_EXISTS:${roleKey}`);
    }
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
   * @description Updates the permission matrix of an existing role.
   */
  async updatePermissions(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    this.assertAuth(actor, SUPERADMIN_USERS_ROLES_PERMISSIONS.UPDATE);
    const parsed = SuperadminUsersRolePermissionUpdateSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminUsersRolesPermissionsValidationException(parsed.error.message);
    }
    const existing = await this.repo.findByKeyAsync(parsed.data.roleKey);
    if (!existing) {
      throw new SuperadminUsersRolesPermissionsNotFoundException(parsed.data.roleKey);
    }
    const updated: RoleDefinitionRecord = {
      ...existing,
      permissions: parsed.data.permissions,
      updatedAt: new Date().toISOString(),
    };
    return this.repo.saveAsync(updated);
  }

  /**
   * @description Soft-deletes a custom role by roleKey.
   */
  async deleteRole(actor: { actorId: string; roleId: string; permissions: readonly string[] }, roleKey: string) {
    this.assertAuth(actor, SUPERADMIN_USERS_ROLES_PERMISSIONS.UPDATE);
    if (!roleKey || roleKey.trim().length === 0) {
      throw new SuperadminUsersRolesPermissionsValidationException('USERS.ROLES.ROLE_KEY_REQUIRED');
    }
    const deleted = await this.repo.softDeleteAsync(roleKey.trim());
    if (!deleted) {
      throw new SuperadminUsersRolesPermissionsNotFoundException(roleKey);
    }
    return { deleted: true, roleKey: roleKey.trim() };
  }

  /**
   * @description Lists platform & library directory users for role security management.
   */
  async listUsers(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    this.assertAuth(actor, SUPERADMIN_USERS_ROLES_PERMISSIONS.VIEW);
    const data = await this.repo.listUsersAsync();
    return { success: true, data, message: 'OK' };
  }
}
