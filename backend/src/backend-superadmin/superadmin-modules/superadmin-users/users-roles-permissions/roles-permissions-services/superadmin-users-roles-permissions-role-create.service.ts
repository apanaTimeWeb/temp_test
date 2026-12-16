// RESPONSIBILITY: Application service for users-roles-permissions CRUD, matrix updates, and security user directory lookup; owns no SQL.
// FLOW: Controllers -> SuperadminUsersRolesPermissionsRoleCreateService -> RolesPermissionsRepositoryPort

import { Inject, Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SUPERADMIN_USERS_ROLES_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-constants/superadmin-users-roles-permissions-constants.js';
import {
  SuperadminUsersRoleCreateSchema,
  SuperadminUsersRolePermissionUpdateSchema,
  SuperadminUsersRolesListQuerySchema,
  SuperadminUsersSecurityUsersQuerySchema,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-dto/superadmin-users-roles-permissions-role-create-request.dto.js';
import {
  SuperadminUsersRolesPermissionsConflictException,
  SuperadminUsersRolesPermissionsNotFoundException,
  SuperadminUsersRolesPermissionsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-exceptions/superadmin-users-roles-permissions-exceptions.js';
import {
  SuperadminUsersRolesPermissionsWriteRepository,
  type RoleDefinitionRecord,
  type RolesPermissionsActorContext,
  type RolesPermissionsRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-repositories/superadmin-users-roles-permissions-write.repository.js';

export type { RoleDefinitionRecord };

@Injectable()
export class SuperadminUsersRolesPermissionsRoleCreateService {
  constructor(
    @Inject(SuperadminUsersRolesPermissionsWriteRepository)
    private readonly repo: RolesPermissionsRepositoryPort,
  ) {}

  private assertAuth(actor: RolesPermissionsActorContext, perm: string) {
    assertSuperadminActor(actor, perm, 'USERS.ROLES.FORBIDDEN');
  }

  /**
   * @description Lists active role definitions with server-side search, category filtering, pagination, and optional RAG formatting.
   */
  async list(actor: RolesPermissionsActorContext, rawFilter?: unknown) {
    this.assertAuth(actor, SUPERADMIN_USERS_ROLES_PERMISSIONS.VIEW);
    const normalizedFilter =
      typeof rawFilter === 'string'
        ? { format: rawFilter === 'rag' ? ('rag' as const) : ('json' as const) }
        : (rawFilter ?? {});
    const parsed = SuperadminUsersRolesListQuerySchema.safeParse(normalizedFilter);
    if (!parsed.success) {
      throw new SuperadminUsersRolesPermissionsValidationException(parsed.error.message);
    }

    if (parsed.data.format === 'rag') {
      const allItems = await this.repo.findAllAsync();
      return {
        format: 'rag' as const,
        total: allItems.length,
        chunks: allItems.map((r) => ({
          id: `role:${r.roleKey}`,
          source: 'superadmin-users-roles-permissions',
          text: `Role ${r.name} (${r.roleKey}): ${r.description}`,
          metadata: { roleKey: r.roleKey, updatedAt: r.updatedAt },
        })),
      };
    }

    const result = await this.repo.listPaginatedAsync({
      search: parsed.data.search,
      roleCategory: parsed.data.roleCategory,
      page: parsed.data.page,
      limit: parsed.data.limit,
    });
    const totalPages = Math.max(1, Math.ceil(result.total / result.limit));

    return {
      total: result.total,
      page: result.page,
      limit: result.limit,
      items: result.items,
      summary: result.summary,
      meta: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages,
        hasNextPage: result.page < totalPages,
        hasPrevPage: result.page > 1,
      },
    };
  }

  /**
   * @description Creates a new custom role definition and optionally copies permissions from a base template role.
   */
  async create(actor: RolesPermissionsActorContext, rawInput: unknown) {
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

    let initialPermissions: Record<string, Record<string, boolean>> = {};
    if (parsed.data.baseRoleKey) {
      const template = await this.repo.findByKeyAsync(parsed.data.baseRoleKey);
      if (template?.permissions) {
        initialPermissions = JSON.parse(JSON.stringify(template.permissions)) as Record<
          string,
          Record<string, boolean>
        >;
      }
    }

    const record: RoleDefinitionRecord = {
      roleKey,
      name: parsed.data.name,
      roleCategory: parsed.data.roleCategory ?? 'custom_staff',
      scope: parsed.data.scope ?? 'single_branch',
      description: parsed.data.description,
      userCount: 0,
      isSystemRole: false,
      temporaryExpiryAllowed: true,
      permissions: initialPermissions,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    return this.repo.saveWithAuditAsync({ record, actor, operation: 'ROLE_CREATED' });
  }

  /**
   * @description Updates the permission matrix of an existing role.
   */
  async updatePermissions(actor: RolesPermissionsActorContext, rawInput: unknown) {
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
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    return this.repo.saveWithAuditAsync({
      record: updated,
      actor,
      operation: 'ROLE_PERMISSIONS_UPDATED',
    });
  }

  /**
   * @description Soft-deletes a custom role by roleKey.
   */
  async deleteRole(actor: RolesPermissionsActorContext, roleKey: string) {
    this.assertAuth(actor, SUPERADMIN_USERS_ROLES_PERMISSIONS.UPDATE);
    const normalizedKey = roleKey?.trim() ?? '';
    if (!normalizedKey) {
      throw new SuperadminUsersRolesPermissionsValidationException('USERS.ROLES.ROLE_KEY_REQUIRED');
    }
    const existing = await this.repo.findByKeyAsync(normalizedKey);
    if (!existing) {
      throw new SuperadminUsersRolesPermissionsNotFoundException(normalizedKey);
    }
    if (existing.isSystemRole) {
      throw new SuperadminUsersRolesPermissionsValidationException('USERS.ROLES.SYSTEM_ROLE_IMMUTABLE');
    }
    const deleted = await this.repo.softDeleteWithAuditAsync(normalizedKey, actor);
    if (!deleted) {
      throw new SuperadminUsersRolesPermissionsNotFoundException(normalizedKey);
    }
    return { deleted: true, roleKey: normalizedKey };
  }

  /**
   * @description Lists platform & tenant users with role assignments, security locks, MFA status, sessions, and login history.
   */
  async listUsers(actor: RolesPermissionsActorContext, rawFilter?: unknown) {
    this.assertAuth(actor, SUPERADMIN_USERS_ROLES_PERMISSIONS.VIEW);
    const parsed = SuperadminUsersSecurityUsersQuerySchema.safeParse(rawFilter ?? {});
    if (!parsed.success) {
      throw new SuperadminUsersRolesPermissionsValidationException(parsed.error.message);
    }
    const result = await this.repo.listUsersPaginatedAsync({
      search: parsed.data.search,
      status: parsed.data.status,
      page: parsed.data.page,
      limit: parsed.data.limit,
    });
    const totalPages = Math.max(1, Math.ceil(result.total / result.limit));
    return {
      success: true,
      data: result.items,
      total: result.total,
      page: result.page,
      limit: result.limit,
      summary: result.summary,
      meta: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages,
        hasNextPage: result.page < totalPages,
        hasPrevPage: result.page > 1,
      },
      message: 'OK',
    };
  }
}
