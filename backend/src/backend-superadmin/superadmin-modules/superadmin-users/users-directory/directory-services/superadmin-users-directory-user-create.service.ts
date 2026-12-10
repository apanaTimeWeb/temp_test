// RESPONSIBILITY: Application service for users-directory (user create): orchestrates SuperadminUsersDirectoryAuthorizationService, SuperadminUsersDirectorySearchRepository, SuperadminUsersDirectoryResponseMapper, SuperadminUsersDirectoryRagMapper, UsersDirectoryAuditPort; owns no SQL (Rule 7).
// FLOW: SuperadminUsersDirectoryCommandController | SuperadminUsersDirectoryQueryController -> SuperadminUsersDirectoryUserCreateService -> SuperadminUsersDirectoryAuthorizationService | SuperadminUsersDirectorySearchRepository | SuperadminUsersDirectoryResponseMapper | SuperadminUsersDirectoryRagMapper | UsersDirectoryAuditPort

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';

import {
  createUsersDirectoryCoreStubs,
  type UsersDirectoryAuditPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/contracts/core-contracts.stub.js';
import { SUPERADMIN_USERS_DIRECTORY_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-constants/superadmin-users-directory-constants.js';
import { SUPERADMIN_USERS_DIRECTORY_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-constants/superadmin-users-directory-events.constants.js';
import { SuperadminUsersDirectoryFilterSchema } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-dto/superadmin-users-directory-filter.dto.js';
import { SuperadminUsersDirectoryUserCreateSchema } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-dto/superadmin-users-directory-user-create-request.dto.js';
import {
  SuperadminUsersDirectoryConflictException,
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
  private readonly stubs = createUsersDirectoryCoreStubs();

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

    const now = new Date().toISOString();
    const record: SuperadminDirectoryUserRecord = Object.freeze({
      id: randomUUID(),
      ...parsed.data,
      status: 'Active',
      updatedAt: now,
    });
    await this.repository.saveAsync(record);

    await (this.audit ?? this.stubs.audit).record({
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
}
