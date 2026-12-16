// RESPONSIBILITY: Request DTO for updating a superadmin backup schedule.
// FLOW: HTTP PATCH /schedules/:id -> SuperadminValidationPipe -> SuperadminBackupOperationsScheduleUpdateRequestDto

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength } from 'class-validator';

import {
  SUPERADMIN_BACKUP_SCOPES,
  type SuperadminBackupScope,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-constants/superadmin-backup-operations-constants.js';

/**
 * Request body DTO for updating an existing backup schedule.
 */
export class SuperadminBackupOperationsScheduleUpdateRequestDto {
  @ApiPropertyOptional({ description: 'Updated schedule name.' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string;

  @ApiPropertyOptional({ description: 'Updated 5-field cron expression.' })
  @IsOptional()
  @IsString()
  @MinLength(5)
  @MaxLength(64)
  cronExpression?: string;

  @ApiPropertyOptional({ enum: SUPERADMIN_BACKUP_SCOPES })
  @IsOptional()
  @IsIn(SUPERADMIN_BACKUP_SCOPES)
  scope?: SuperadminBackupScope;

  @ApiPropertyOptional({ description: 'Target library UUID when scope is TENANT_SNAPSHOT.' })
  @IsOptional()
  @IsUUID()
  libraryId?: string;

  @ApiPropertyOptional({ description: 'Whether the schedule is enabled.' })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @ApiPropertyOptional({ description: 'Frontend alias for enabled flag.' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Updated schedule frequency preset.' })
  @IsOptional()
  @IsIn(['HOURLY_WAL', 'DAILY', 'TWICE_DAILY', 'WEEKLY'])
  frequency?: 'HOURLY_WAL' | 'DAILY' | 'TWICE_DAILY' | 'WEEKLY';

  @ApiPropertyOptional({ description: 'Updated storage cluster.' })
  @IsOptional()
  @IsIn(['DUAL_REGION', 'PRIMARY_ONLY', 'GLACIER_ARCHIVE', 'AWS_S3_STANDARD'])
  storageTarget?: 'DUAL_REGION' | 'PRIMARY_ONLY' | 'GLACIER_ARCHIVE' | 'AWS_S3_STANDARD';

  @ApiPropertyOptional({ description: 'Updated retention window in days.' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(3650)
  retentionDays?: number;

  @ApiPropertyOptional({ description: 'Updated cipher standard.' })
  @IsOptional()
  @IsIn(['AES_256_GCM', 'CHACHA20'])
  encryptionStandard?: 'AES_256_GCM' | 'CHACHA20';
}
