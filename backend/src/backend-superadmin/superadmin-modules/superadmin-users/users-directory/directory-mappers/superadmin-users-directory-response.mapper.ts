// RESPONSIBILITY: Pure response mapping for users-directory; no I/O.
// FLOW: Services -> SuperadminUsersDirectoryResponseMapper -> mapped output

import { Injectable } from '@nestjs/common';

import { computeUsersDirectoryKpiSummary } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-domain/superadmin-users-directory-read-model.domain.js';

import type { SuperadminUsersDirectoryCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-dto/superadmin-users-directory-command-response.dto.js';
import type { SuperadminUsersDirectoryUserDirectoryResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-dto/superadmin-users-directory-user-directory-response.dto.js';
import type {
  SuperadminDirectoryUserRecord,
  UsersDirectoryKpiSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

@Injectable()
export class SuperadminUsersDirectoryResponseMapper {
  toDirectoryResponse(input: {
    items: readonly SuperadminDirectoryUserRecord[];
    total: number;
    page: number;
    limit: number;
    summary?: UsersDirectoryKpiSummary;
    allItems?: readonly SuperadminDirectoryUserRecord[];
  }): SuperadminUsersDirectoryUserDirectoryResponseDto {
    return {
      items: input.items,
      total: input.total,
      page: input.page,
      limit: input.limit,
      summary: input.summary ?? computeUsersDirectoryKpiSummary(input.allItems ?? input.items),
      generatedAt: new Date().toISOString(),
    };
  }

  toCommandResponse(input: {
    operation: string;
    user: SuperadminDirectoryUserRecord;
    eventType: string;
  }): SuperadminUsersDirectoryCommandResponseDto {
    return {
      success: true,
      operation: input.operation,
      user: input.user,
      eventType: input.eventType,
      occurredAt: new Date().toISOString(),
    };
  }
}
