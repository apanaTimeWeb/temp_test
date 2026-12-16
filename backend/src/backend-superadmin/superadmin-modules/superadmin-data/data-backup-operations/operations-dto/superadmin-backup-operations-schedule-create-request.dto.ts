// RESPONSIBILITY: Request DTO for creating a superadmin backup schedule.
// FLOW: HTTP POST /schedules -> SuperadminValidationPipe -> SuperadminBackupOperationsScheduleCreateRequestDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength } from 'class-validator';

import {
  SUPERADMIN_BACKUP_SCOPES,
  type SuperadminBackupScope,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-constants/superadmin-backup-operations-constants.js';

/**
 * Request body DTO for creating a backup schedule.
 */
export class SuperadminBackupOperationsScheduleCreateRequestDto {
  @ApiProperty({ description: 'Human-readable schedule name.', example: 'Nightly Platform Backup' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @ApiProperty({ description: 'Standard 5-field cron expression.', example: '0 2 * * *' })
  @IsString()
  @MinLength(5)
  @MaxLength(64)
  cronExpression!: string;

  @ApiProperty({ enum: SUPERADMIN_BACKUP_SCOPES, example: 'FULL_PLATFORM' })
  @IsIn(SUPERADMIN_BACKUP_SCOPES)
  scope!: SuperadminBackupScope;

  @ApiPropertyOptional({ description: 'Required library UUID when scope is TENANT_SNAPSHOT.' })
  @IsOptional()
  @IsUUID()
  libraryId?: string;

  @ApiPropertyOptional({ description: 'Whether the schedule starts enabled.', default: true })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @ApiPropertyOptional({ description: 'Frontend alias for enabled flag.' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Schedule frequency preset.' })
  @IsOptional()
  @IsIn(['HOURLY_WAL', 'DAILY', 'TWICE_DAILY', 'WEEKLY'])
  frequency?: 'HOURLY_WAL' | 'DAILY' | 'TWICE_DAILY' | 'WEEKLY';

  @ApiPropertyOptional({ description: 'Target backup storage cluster.' })
  @IsOptional()
  @IsIn(['DUAL_REGION', 'PRIMARY_ONLY', 'GLACIER_ARCHIVE', 'AWS_S3_STANDARD'])
  storageTarget?: 'DUAL_REGION' | 'PRIMARY_ONLY' | 'GLACIER_ARCHIVE' | 'AWS_S3_STANDARD';

  @ApiPropertyOptional({ description: 'Retention days (1-3650).' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(3650)
  retentionDays?: number;

  @ApiPropertyOptional({ description: 'Encryption cipher standard.' })
  @IsOptional()
  @IsIn(['AES_256_GCM', 'CHACHA20'])
  encryptionStandard?: 'AES_256_GCM' | 'CHACHA20';
}
