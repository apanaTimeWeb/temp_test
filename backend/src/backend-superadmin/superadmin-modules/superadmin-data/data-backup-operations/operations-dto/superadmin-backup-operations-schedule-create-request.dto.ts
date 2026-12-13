// RESPONSIBILITY: Request DTO for creating a superadmin backup schedule.
// FLOW: HTTP POST /schedules -> SuperadminValidationPipe -> SuperadminBackupOperationsScheduleCreateRequestDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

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

  @ApiProperty({ enum: SUPERADMIN_BACKUP_SCOPES, example: 'PLATFORM_FULL' })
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
}
