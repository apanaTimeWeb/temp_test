// RESPONSIBILITY: Application service for users-directory (user create): orchestrates SuperadminUsersDirectoryAuthorizationService, SuperadminUsersDirectorySearchRepository, SuperadminUsersDirectoryResponseMapper, SuperadminUsersDirectoryRagMapper, UsersDirectoryAuditPort; owns no SQL (Rule 7).
// FLOW: SuperadminUsersDirectoryCommandController | SuperadminUsersDirectoryQueryController -> SuperadminUsersDirectoryUserCreateService -> SuperadminUsersDirectoryAuthorizationService | SuperadminUsersDirectorySearchRepository | SuperadminUsersDirectoryResponseMapper | SuperadminUsersDirectoryRagMapper | UsersDirectoryAuditPort

import { randomBytes, randomUUID, scryptSync } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';

import type { UsersDirectoryAuditPort } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/contracts/core-contracts.stub.js';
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
import { SuperadminUsersDirectorySearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-search.repository.js';
import { SuperadminUsersDirectoryAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-authorization.service.js';

import type { SuperadminUsersDirectoryCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-dto/superadmin-users-directory-command-response.dto.js';
import type {
  SuperadminDirectoryUserRecord,
  UsersDirectoryActorContext,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

/**
 * superadmin-users-directory-user-create.service implementation.
 */
@Injectable()
export class SuperadminUsersDirectoryUserCreateService {
  constructor(
    private readonly auth: SuperadminUsersDirectoryAuthorizationService,
    private readonly repository: SuperadminUsersDirectorySearchRepository,
    private readonly responseMapper: SuperadminUsersDirectoryResponseMapper,
    private readonly ragMapper: SuperadminUsersDirectoryRagMapper,
    @Optional() private readonly audit?: UsersDirectoryAuditPort,
  ) {}

  /**
   * @description Executes list operation.
   * @returns Promise resolving to the operation result.
   */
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
      page: parsed.data.page,
      limit: parsed.data.limit,
    });
    const res = this.responseMapper.toDirectoryResponse({
      items: pageResult.items,
      total: pageResult.total,
      page: pageResult.page,
      limit: pageResult.limit,
      allItems: await this.repository.allAsync(),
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
    const now = new Date().toISOString();
    const record: SuperadminDirectoryUserRecord = Object.freeze({
      id: randomUUID(),
      ...userFields,
      status: 'Active',
      ...(hasTempPassword ? { isTemporaryPassword: true } : {}),
      updatedAt: now,
    });
    await this.repository.saveAsync(record);

    if (hasTempPassword) {
      const salt = randomBytes(16).toString('hex');
      const derived = scryptSync(rawPassword, salt, 64).toString('hex');
      const passwordHash = `${salt}:${derived}`;
      await this.repository.provisionIdentityAccountAsync(record, passwordHash, true);
    }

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

  /**
   * @description Updates an existing user's profile fields in the directory.
   * @returns Promise resolving to command response DTO.
   */
  async update(
    actor: UsersDirectoryActorContext,
    id: string,
    rawInput: unknown,
  ): Promise<SuperadminUsersDirectoryCommandResponseDto> {
    this.auth.assertAuthorized(actor, SUPERADMIN_USERS_DIRECTORY_PERMISSIONS.CREATE);
    if (!rawInput || typeof rawInput !== 'object') {
      throw new SuperadminUsersDirectoryValidationException('Invalid update payload');
    }
    const input = rawInput as Record<string, unknown>;
    const updated = await this.repository.updateByIdAsync(id, {
      ...(typeof input.name === 'string' && input.name.trim() ? { name: input.name.trim() } : {}),
      ...(typeof input.username === 'string' && input.username.trim() ? { username: input.username.trim() } : {}),
      ...(typeof input.email === 'string' && input.email.trim() ? { email: input.email.trim() } : {}),
      ...(typeof input.role === 'string' && input.role.trim() ? { role: input.role.trim() as SuperadminDirectoryUserRecord['role'] } : {}),
      ...(typeof input.branch === 'string' && input.branch.trim() ? { branch: input.branch.trim() } : {}),
      ...(typeof input.twoFactor === 'boolean' ? { twoFactor: input.twoFactor } : {}),
    });
    if (!updated) throw new SuperadminUsersDirectoryNotFoundException(id);
    return this.responseMapper.toCommandResponse({
      operation: 'update',
      user: updated,
      eventType: SUPERADMIN_USERS_DIRECTORY_EVENTS.USER_CREATED,
    });
  }

  /**
   * @description Updates an existing user's Active/Suspended status in the directory.
   * @returns Promise resolving to command response DTO.
   */
  async updateStatus(
    actor: UsersDirectoryActorContext,
    id: string,
    rawInput: unknown,
  ): Promise<SuperadminUsersDirectoryCommandResponseDto> {
    this.auth.assertAuthorized(actor, SUPERADMIN_USERS_DIRECTORY_PERMISSIONS.CREATE);
    const status = (rawInput as { status?: unknown })?.status;
    if (status !== 'Active' && status !== 'Suspended') {
      throw new SuperadminUsersDirectoryValidationException('status must be Active or Suspended');
    }
    const updated = await this.repository.updateByIdAsync(id, { status });
    if (!updated) throw new SuperadminUsersDirectoryNotFoundException(id);
    return this.responseMapper.toCommandResponse({
      operation: 'status',
      user: updated,
      eventType: SUPERADMIN_USERS_DIRECTORY_EVENTS.USER_CREATED,
    });
  }

  /**
   * @description Lists registered platform libraries for user assignment dropdowns.
   */
  async listLibraries(
    actor: UsersDirectoryActorContext,
    search?: string,
  ): Promise<{ success: true; data: ReadonlyArray<{ id: string; name: string; code: string; city: string }>; message: string }> {
    this.auth.assertAuthorized(actor, SUPERADMIN_USERS_DIRECTORY_PERMISSIONS.VIEW);
    const items = await this.repository.listLibrariesAsync(search);
    return { success: true, data: items, message: 'OK' };
  }
}
