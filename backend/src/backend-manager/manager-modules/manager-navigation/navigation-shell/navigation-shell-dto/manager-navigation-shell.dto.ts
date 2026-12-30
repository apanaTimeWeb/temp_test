// RESPONSIBILITY: Validated query DTOs and response DTO interfaces for manager-navigation/navigation-shell (Rules 3, 94, 117).
// FLOW: HTTP Query -> ValidationPipe -> ManagerNavigationShellQueryController -> Service

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsUUID } from 'class-validator';

/** Query parameters accepted by manager navigation GET endpoints (including Rule 117 RAG mode). */
export class ManagerNavigationShellQueryDto {
  @ApiPropertyOptional({
    description: 'Optional branch UUID (must match JWT branch scope when pinned).',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID('all')
  branchId?: string;

  @ApiPropertyOptional({
    description: 'Output projection format (`json` envelope or `rag` markdown).',
    enum: ['json', 'rag'],
    default: 'json',
  })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

/** Response DTO item for header notification list. */
export interface ManagerNavigationNotificationItem {
  readonly id: string;
  readonly title: string;
  readonly message: string;
  readonly description: string;
  readonly createdAt: string;
  readonly category: string;
  readonly priority: string;
  readonly isRead: boolean;
  readonly read: boolean;
  readonly branchName: string;
  readonly branch: string;
}

/** Response DTO payload for authenticated manager header profile. */
export interface ManagerNavigationProfileData {
  readonly userName: string;
  readonly userEmail: string;
  readonly libraryName: string;
  readonly branchLabel: string;
  readonly tenantId: string;
  readonly branchId: string | null;
  readonly userId: string;
  readonly photoUrl: string | null;
}
