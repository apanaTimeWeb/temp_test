import { Injectable, Optional } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  createUsersDirectoryCoreStubs,
  type UsersDirectoryAuditPort,
} from '../contracts/core-contracts.stub.ts';
import { SUPERADMIN_USERS_DIRECTORY_PERMISSIONS } from '../directory-constants/superadmin-users-directory-constants.ts';
import { SUPERADMIN_USERS_DIRECTORY_EVENTS } from '../directory-constants/superadmin-users-directory-events.constants.ts';
import type { SuperadminUsersDirectoryCommandResponseDto } from '../directory-dto/superadmin-users-directory-command-response.dto.ts';
import { SuperadminUsersDirectoryFilterSchema } from '../directory-dto/superadmin-users-directory-filter.dto.ts';
import { SuperadminUsersDirectoryUserCreateSchema } from '../directory-dto/superadmin-users-directory-user-create-request.dto.ts';
import {
  SuperadminUsersDirectoryConflictException,
  SuperadminUsersDirectoryValidationException,
} from '../directory-exceptions/superadmin-users-directory-exceptions.ts';
import { SuperadminUsersDirectoryRagMapper } from '../directory-mappers/superadmin-users-directory-rag.mapper.ts';
import { SuperadminUsersDirectoryResponseMapper } from '../directory-mappers/superadmin-users-directory-response.mapper.ts';
import { SuperadminUsersDirectorySearchRepository } from '../directory-repositories/superadmin-users-directory-search.repository.ts';
import type {
  SuperadminDirectoryUserRecord,
  UsersDirectoryActorContext,
} from '../directory-types/superadmin-users-directory-types.ts';
import { SuperadminUsersDirectoryAuthorizationService } from './superadmin-users-directory-authorization.service.ts';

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

  list(actor: UsersDirectoryActorContext, rawFilter: unknown) {
    this.auth.assertAuthorized(actor, SUPERADMIN_USERS_DIRECTORY_PERMISSIONS.VIEW);
    const parsed = SuperadminUsersDirectoryFilterSchema.safeParse(rawFilter ?? {});
    if (!parsed.success) {
      throw new SuperadminUsersDirectoryValidationException(parsed.error.message);
    }
    const pageResult = this.repository.list({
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
      allItems: this.repository.all(),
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

    if (this.repository.findByUsernameOrEmail(parsed.data.username, parsed.data.email)) {
      throw new SuperadminUsersDirectoryConflictException('USERS.DIRECTORY.DUPLICATE_USER');
    }

    const now = new Date().toISOString();
    const record: SuperadminDirectoryUserRecord = Object.freeze({
      id: randomUUID(),
      ...parsed.data,
      status: 'Active',
      updatedAt: now,
    });
    this.repository.save(record);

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
