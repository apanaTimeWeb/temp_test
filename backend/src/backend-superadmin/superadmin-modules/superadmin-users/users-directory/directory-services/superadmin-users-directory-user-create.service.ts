// RESPONSIBILITY: Application service for users-directory listing, creation, updates, status changes, and library lookup.
// FLOW: Controllers -> SuperadminUsersDirectoryUserCreateService -> UsersDirectoryRepositoryPort | Mappers

import { randomBytes, randomUUID, scryptSync } from 'node:crypto';
import { Injectable, Optional } from '@nestjs/common';
import { z } from 'zod';

import { SUPERADMIN_USERS_DIRECTORY_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-constants/superadmin-users-directory-constants.js';
import { SUPERADMIN_USERS_DIRECTORY_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-constants/superadmin-users-directory-events.constants.js';
import { SuperadminUsersDirectoryFilterSchema } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-dto/superadmin-users-directory-filter.dto.js';
import { SuperadminUsersDirectoryUserCreateSchema } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-dto/superadmin-users-directory-user-create-request.dto.js';
import {
  SuperadminUsersDirectoryConflictException,
  SuperadminUsersDirectoryNotFoundException,
  SuperadminUsersDirectoryValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-exceptions/superadmin-users-directory-exceptions.js';
import { SuperadminUsersDirectoryRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-mappers/superadmin-users-directory-rag.mapper.js';
import { SuperadminUsersDirectoryResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-mappers/superadmin-users-directory-response.mapper.js';
import { SuperadminUsersDirectoryAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-authorization.service.js';

import type { SuperadminUsersDirectoryCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-dto/superadmin-users-directory-command-response.dto.js';
import type {
  SuperadminDirectoryUserRecord,
  UsersDirectoryActorContext,
  UsersDirectoryAuditPort,
  UsersDirectoryRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

const SuperadminUsersDirectoryUserUpdatePayloadSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  username: z.string().trim().min(3).max(64).optional(),
  email: z.string().trim().email().max(254).optional(),
  role: z.enum(['SuperAdmin', 'Admin', 'Manager']).optional(),
  branch: z.string().trim().min(1).max(120).optional(),
  twoFactor: z.boolean().optional(),
});

const SuperadminUsersDirectoryStatusPayloadSchema = z.object({
  status: z.enum(['Active', 'Suspended']),
});

@Injectable()
export class SuperadminUsersDirectoryUserCreateService {
  constructor(
    private readonly auth: SuperadminUsersDirectoryAuthorizationService,
    private readonly repository: UsersDirectoryRepositoryPort,
    private readonly responseMapper: SuperadminUsersDirectoryResponseMapper,
    private readonly ragMapper: SuperadminUsersDirectoryRagMapper,
    @Optional() private readonly audit?: UsersDirectoryAuditPort,
  ) {}

  async list(actor: UsersDirectoryActorContext, rawFilter: unknown) {
    this.auth.assertAuthorized(actor, SUPERADMIN_USERS_DIRECTORY_PERMISSIONS.VIEW);
    const parsed = SuperadminUsersDirectoryFilterSchema.safeParse(rawFilter ?? {});
    if (!parsed.success) {
      throw new SuperadminUsersDirectoryValidationException(parsed.error.message);
    }
    const pageResult = await this.repository.listAsync({
      search: parsed.data.search,
      role: parsed.data.role,
      status: parsed.data.status,
      twoFactor: parsed.data.twoFactor,
      branch: parsed.data.branch,
      page: parsed.data.page,
      limit: parsed.data.limit,
    });
    const res = this.responseMapper.toDirectoryResponse({
      items: pageResult.items,
      total: pageResult.total,
      page: pageResult.page,
      limit: pageResult.limit,
      summary: pageResult.summary,
    });
    if (parsed.data.format === 'rag') {
      return this.ragMapper.toRagDocument(res);
    }
    return res;
  }

  async create(
    actor: UsersDirectoryActorContext,
    rawInput: unknown,
  ): Promise<SuperadminUsersDirectoryCommandResponseDto> {
    this.auth.assertAuthorized(actor, SUPERADMIN_USERS_DIRECTORY_PERMISSIONS.CREATE);
    const parsed = SuperadminUsersDirectoryUserCreateSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminUsersDirectoryValidationException(parsed.error.message);
    }

    if (await this.repository.findByUsernameOrEmailAsync(parsed.data.username, parsed.data.email)) {
      throw new SuperadminUsersDirectoryConflictException('USERS.DIRECTORY.DUPLICATE_USER');
    }

    const { password: rawPassword, ...userFields } = parsed.data;
    const hasTempPassword = typeof rawPassword === 'string' && rawPassword.length > 0;
    let passwordHash: string | undefined;
    if (hasTempPassword) {
      const salt = randomBytes(16).toString('hex');
      const derived = scryptSync(rawPassword, salt, 64).toString('hex');
      passwordHash = `${salt}:${derived}`;
    }

    const now = new Date().toISOString();
    const record: SuperadminDirectoryUserRecord = Object.freeze({
      id: randomUUID(),
      ...userFields,
      status: 'Active',
      ...(hasTempPassword ? { isTemporaryPassword: true } : {}),
      updatedAt: now,
    });

    await this.repository.saveWithAuditAsync({
      record,
      operation: 'CREATE_DIRECTORY_USER',
      actor,
      passwordHash,
      isTemporaryPassword: hasTempPassword,
    });

    await this.audit?.record({
      actor,
      operation: SUPERADMIN_USERS_DIRECTORY_EVENTS.USER_CREATED,
      resourceId: record.id,
      payload: { username: record.username, role: record.role },
    });

    return this.responseMapper.toCommandResponse({
      operation: 'create',
      user: record,
      eventType: SUPERADMIN_USERS_DIRECTORY_EVENTS.USER_CREATED,
    });
  }

  async update(
    actor: UsersDirectoryActorContext,
    id: string,
    rawInput: unknown,
  ): Promise<SuperadminUsersDirectoryCommandResponseDto> {
    this.auth.assertAuthorized(actor, SUPERADMIN_USERS_DIRECTORY_PERMISSIONS.CREATE);
    const parsed = SuperadminUsersDirectoryUserUpdatePayloadSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminUsersDirectoryValidationException(parsed.error.message);
    }
    const updated = await this.repository.updateByIdAsync(
      id,
      parsed.data,
      actor,
      'UPDATE_DIRECTORY_USER',
    );
    if (!updated) throw new SuperadminUsersDirectoryNotFoundException(id);
    return this.responseMapper.toCommandResponse({
      operation: 'update',
      user: updated,
      eventType: SUPERADMIN_USERS_DIRECTORY_EVENTS.USER_CREATED,
    });
  }

  async updateStatus(
    actor: UsersDirectoryActorContext,
    id: string,
    rawInput: unknown,
  ): Promise<SuperadminUsersDirectoryCommandResponseDto> {
    this.auth.assertAuthorized(actor, SUPERADMIN_USERS_DIRECTORY_PERMISSIONS.CREATE);
    const parsed = SuperadminUsersDirectoryStatusPayloadSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminUsersDirectoryValidationException('status must be Active or Suspended');
    }
    const updated = await this.repository.updateByIdAsync(
      id,
      { status: parsed.data.status },
      actor,
      'UPDATE_DIRECTORY_USER_STATUS',
    );
    if (!updated) throw new SuperadminUsersDirectoryNotFoundException(id);
    return this.responseMapper.toCommandResponse({
      operation: 'status',
      user: updated,
      eventType: SUPERADMIN_USERS_DIRECTORY_EVENTS.USER_CREATED,
    });
  }

  /**
   * Soft-deletes a directory user while blocking self-deletion of the calling Superadmin account.
   */
  async softDelete(
    actor: UsersDirectoryActorContext,
    id: string,
  ): Promise<SuperadminUsersDirectoryCommandResponseDto> {
    this.auth.assertAuthorized(actor, SUPERADMIN_USERS_DIRECTORY_PERMISSIONS.CREATE);
    if (!id || id.trim().length === 0) {
      throw new SuperadminUsersDirectoryValidationException('User identifier is required');
    }
    if (actor.actorId && actor.actorId.toLowerCase() === id.trim().toLowerCase()) {
      throw new SuperadminUsersDirectoryValidationException('You cannot delete your own active account');
    }
    const deleted = await this.repository.softDeleteByIdAsync(id.trim(), actor);
    if (!deleted) {
      throw new SuperadminUsersDirectoryNotFoundException(id);
    }
    await this.audit?.record({
      actor,
      operation: SUPERADMIN_USERS_DIRECTORY_EVENTS.USER_DELETED,
      resourceId: deleted.id,
      payload: { username: deleted.username, role: deleted.role },
    });
    return this.responseMapper.toCommandResponse({
      operation: 'delete',
      user: deleted,
      eventType: SUPERADMIN_USERS_DIRECTORY_EVENTS.USER_DELETED,
    });
  }

  async listLibraries(
    actor: UsersDirectoryActorContext,
    search?: string,
  ): Promise<{ success: true; data: ReadonlyArray<{ id: string; name: string; code: string; city: string }>; message: string }> {
    this.auth.assertAuthorized(actor, SUPERADMIN_USERS_DIRECTORY_PERMISSIONS.VIEW);
    const items = await this.repository.listLibrariesAsync(search);
    return { success: true, data: items, message: 'OK' };
  }
}
