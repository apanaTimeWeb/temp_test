// RESPONSIBILITY: Application service for users-directory listing, creation, updates, status changes, soft-delete, and library lookup.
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

const SuperadminUsersDirectoryUserUpdatePayloadSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    username: z.string().trim().min(3).max(64).optional(),
    email: z.string().trim().email().max(254).optional(),
    role: z.enum(['SuperAdmin', 'Admin', 'Manager']).optional(),
    branch: z.string().trim().min(1).max(120).optional(),
    twoFactor: z.boolean().optional(),
  })
  .strict();

const SuperadminUsersDirectoryStatusPayloadSchema = z
  .object({
    status: z.enum(['Active', 'Suspended']),
  })
  .strict();

function formatZodIssueFields(issues: readonly { readonly path: readonly PropertyKey[] }[]): string {
  const fields = issues.map((i) => (i.path.length > 0 ? i.path.join('.') : 'payload'));
  return Array.from(new Set(fields)).join(',') || 'payload';
}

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
      throw new SuperadminUsersDirectoryValidationException(
        `USERS.DIRECTORY.VALIDATION_FAILED:${formatZodIssueFields(parsed.error.issues)}`,
      );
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

  private async resolveCanonicalTargetId(id: string): Promise<string> {
    const trimmed = id.trim();
    const found = await this.repository.findByIdAsync(trimmed);
    return (found?.id ?? trimmed).trim().toLowerCase();
  }

  async create(
    actor: UsersDirectoryActorContext,
    rawInput: unknown,
  ): Promise<SuperadminUsersDirectoryCommandResponseDto> {
    this.auth.assertAuthorized(actor, SUPERADMIN_USERS_DIRECTORY_PERMISSIONS.CREATE);
    const parsed = SuperadminUsersDirectoryUserCreateSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminUsersDirectoryValidationException(
        `USERS.DIRECTORY.VALIDATION_FAILED:${formatZodIssueFields(parsed.error.issues)}`,
      );
    }
    const requestedRole: string = parsed.data.role;
    if (requestedRole === 'SuperAdmin' && String(actor.roleId ?? '').toUpperCase() !== 'SUPERADMIN') {
      throw new SuperadminUsersDirectoryValidationException('Only SuperAdmin actors can assign the SuperAdmin role');
    }

    if (await this.repository.findByUsernameOrEmailAsync(parsed.data.username, parsed.data.email)) {
      throw new SuperadminUsersDirectoryConflictException('USERS.DIRECTORY.DUPLICATE_USER');
    }

    const { password: rawPassword, ...userFields } = parsed.data;
    const hasTempPassword = typeof rawPassword === 'string' && rawPassword.length > 0;
    const secretMaterial = hasTempPassword ? rawPassword : randomBytes(24).toString('base64url');
    const salt = randomBytes(16).toString('hex');
    const derived = scryptSync(secretMaterial, salt, 64).toString('hex');
    const passwordHash = `${salt}:${derived}`;

    const now = new Date().toISOString();
    const record: SuperadminDirectoryUserRecord = Object.freeze({
      id: randomUUID(),
      ...userFields,
      status: 'Active',
      isTemporaryPassword: true,
      updatedAt: now,
    });

    await this.repository.saveWithAuditAsync({
      record,
      operation: 'CREATE_DIRECTORY_USER',
      actor,
      passwordHash,
      isTemporaryPassword: true,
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
      throw new SuperadminUsersDirectoryValidationException(
        `USERS.DIRECTORY.VALIDATION_FAILED:${formatZodIssueFields(parsed.error.issues)}`,
      );
    }
    if (parsed.data.role === 'SuperAdmin' && String(actor.roleId ?? '').toUpperCase() !== 'SUPERADMIN') {
      throw new SuperadminUsersDirectoryValidationException('Only SuperAdmin actors can assign the SuperAdmin role');
    }
    const canonicalTargetId = await this.resolveCanonicalTargetId(id);
    if (actor.actorId && actor.actorId.trim().toLowerCase() === canonicalTargetId && parsed.data.role && parsed.data.role !== 'SuperAdmin') {
      throw new SuperadminUsersDirectoryValidationException('You cannot downgrade your own active SuperAdmin role');
    }
    const updated = await this.repository.updateByIdAsync(id, parsed.data, actor, 'UPDATE_DIRECTORY_USER');
    if (!updated) throw new SuperadminUsersDirectoryNotFoundException(id);
    await this.audit?.record({
      actor,
      operation: SUPERADMIN_USERS_DIRECTORY_EVENTS.USER_UPDATED,
      resourceId: updated.id,
      payload: { username: updated.username, role: updated.role },
    });
    return this.responseMapper.toCommandResponse({
      operation: 'update',
      user: updated,
      eventType: SUPERADMIN_USERS_DIRECTORY_EVENTS.USER_UPDATED,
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
      throw new SuperadminUsersDirectoryValidationException('USERS.DIRECTORY.INVALID_STATUS');
    }
    const canonicalTargetId = await this.resolveCanonicalTargetId(id);
    if (actor.actorId && actor.actorId.trim().toLowerCase() === canonicalTargetId && parsed.data.status === 'Suspended') {
      throw new SuperadminUsersDirectoryValidationException('You cannot suspend your own active account');
    }
    const updated = await this.repository.updateByIdAsync(id, { status: parsed.data.status }, actor, 'UPDATE_DIRECTORY_USER_STATUS');
    if (!updated) throw new SuperadminUsersDirectoryNotFoundException(id);
    await this.audit?.record({
      actor,
      operation: SUPERADMIN_USERS_DIRECTORY_EVENTS.USER_UPDATED,
      resourceId: updated.id,
      payload: { status: updated.status },
    });
    return this.responseMapper.toCommandResponse({
      operation: 'status',
      user: updated,
      eventType: SUPERADMIN_USERS_DIRECTORY_EVENTS.USER_UPDATED,
    });
  }

  async softDelete(
    actor: UsersDirectoryActorContext,
    id: string,
  ): Promise<SuperadminUsersDirectoryCommandResponseDto> {
    this.auth.assertAuthorized(actor, SUPERADMIN_USERS_DIRECTORY_PERMISSIONS.CREATE);
    if (!id || id.trim().length === 0) {
      throw new SuperadminUsersDirectoryValidationException('USERS.DIRECTORY.USER_ID_REQUIRED');
    }
    const canonicalTargetId = await this.resolveCanonicalTargetId(id);
    if (actor.actorId && actor.actorId.trim().toLowerCase() === canonicalTargetId) {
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
