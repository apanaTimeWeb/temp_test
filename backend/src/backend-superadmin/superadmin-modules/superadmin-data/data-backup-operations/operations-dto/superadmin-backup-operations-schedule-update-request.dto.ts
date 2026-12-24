// RESPONSIBILITY: Request DTO for updating a superadmin backup schedule.
// FLOW: HTTP PATCH /schedules/:id -> SuperadminValidationPipe -> SuperadminBackupOperationsScheduleUpdateRequestDto

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength } from 'class-validator';

import {
  SUPERADMIN_BACKUP_ENCRYPTION_STANDARDS,
  SUPERADMIN_BACKUP_FREQUENCIES,
  SUPERADMIN_BACKUP_SCOPES,
  SUPERADMIN_BACKUP_STORAGE_TARGETS,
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

  @ApiPropertyOptional({ description: 'Updated schedule frequency preset.', enum: SUPERADMIN_BACKUP_FREQUENCIES })
  @IsOptional()
  @IsIn(SUPERADMIN_BACKUP_FREQUENCIES)
  frequency?: (typeof SUPERADMIN_BACKUP_FREQUENCIES)[number];

  @ApiPropertyOptional({ description: 'Updated storage cluster.', enum: SUPERADMIN_BACKUP_STORAGE_TARGETS })
  @IsOptional()
  @IsIn(SUPERADMIN_BACKUP_STORAGE_TARGETS)
  storageTarget?: (typeof SUPERADMIN_BACKUP_STORAGE_TARGETS)[number];

  @ApiPropertyOptional({ description: 'Updated retention window in days.' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(3650)
  retentionDays?: number;

  @ApiPropertyOptional({ description: 'Updated cipher standard.', enum: SUPERADMIN_BACKUP_ENCRYPTION_STANDARDS })
  @IsOptional()
  @IsIn(SUPERADMIN_BACKUP_ENCRYPTION_STANDARDS)
  encryptionStandard?: (typeof SUPERADMIN_BACKUP_ENCRYPTION_STANDARDS)[number];
}
