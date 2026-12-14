// RESPONSIBILITY: Query filter DTO for listing superadmin backup operations and schedules.
// FLOW: HTTP GET -> SuperadminValidationPipe -> SuperadminBackupOperationsFilterDto

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsUUID } from 'class-validator';

import {
  SUPERADMIN_BACKUP_SCOPES,
  SUPERADMIN_BACKUP_STATUSES,
  type SuperadminBackupScope,
  type SuperadminBackupStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-constants/superadmin-backup-operations-constants.js';

/**
 * Query filter DTO for backup operations list endpoints.
 */
export class SuperadminBackupOperationsFilterDto {
  @ApiPropertyOptional({ enum: SUPERADMIN_BACKUP_SCOPES, example: 'PLATFORM_FULL' })
  @IsOptional()
  @IsIn(SUPERADMIN_BACKUP_SCOPES)
  scope?: SuperadminBackupScope;

  @ApiPropertyOptional({ enum: SUPERADMIN_BACKUP_STATUSES, example: 'QUEUED' })
  @IsOptional()
  @IsIn(SUPERADMIN_BACKUP_STATUSES)
  status?: SuperadminBackupStatus;

  @ApiPropertyOptional({ description: 'Optional tenant library UUID filter.' })
  @IsOptional()
  @IsUUID()
  libraryId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'], example: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
