import { Injectable } from '@nestjs/common';
import { computeUsersDirectoryKpiSummary } from '../directory-domain/superadmin-users-directory-read-model.domain.ts';
import type { SuperadminUsersDirectoryCommandResponseDto } from '../directory-dto/superadmin-users-directory-command-response.dto.ts';
import type { SuperadminUsersDirectoryUserDirectoryResponseDto } from '../directory-dto/superadmin-users-directory-user-directory-response.dto.ts';
import type { SuperadminDirectoryUserRecord } from '../directory-types/superadmin-users-directory-types.ts';

@Injectable()
export class SuperadminUsersDirectoryResponseMapper {
  toDirectoryResponse(input: {
    items: readonly SuperadminDirectoryUserRecord[];
    total: number;
    page: number;
    limit: number;
    allItems?: readonly SuperadminDirectoryUserRecord[];
  }): SuperadminUsersDirectoryUserDirectoryResponseDto {
    return {
      items: input.items,
      total: input.total,
      page: input.page,
      limit: input.limit,
      summary: computeUsersDirectoryKpiSummary(input.allItems ?? input.items),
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
