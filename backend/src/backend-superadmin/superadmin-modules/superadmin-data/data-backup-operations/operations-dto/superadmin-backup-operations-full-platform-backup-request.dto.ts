// RESPONSIBILITY: Request DTO for triggering a superadmin backup operation.
// FLOW: HTTP POST -> SuperadminValidationPipe -> SuperadminBackupOperationsFullPlatformBackupRequestDto

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

import {
  SUPERADMIN_BACKUP_SCOPES,
  type SuperadminBackupScope,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-constants/superadmin-backup-operations-constants.js';

/**
 * Request body DTO for triggering a platform-full or tenant-snapshot backup operation.
 */
export class SuperadminBackupOperationsFullPlatformBackupRequestDto {
  @ApiPropertyOptional({ enum: SUPERADMIN_BACKUP_SCOPES, example: 'PLATFORM_FULL' })
  @IsOptional()
  @IsIn(SUPERADMIN_BACKUP_SCOPES)
  scope?: SuperadminBackupScope;

  @ApiPropertyOptional({
    description: 'Required library UUID when scope is TENANT_SNAPSHOT.',
  })
  @IsOptional()
  @IsUUID()
  libraryId?: string;

  @ApiPropertyOptional({ description: 'Custom snapshot label.' })
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(64)
  snapshotLabel?: string;

  @ApiPropertyOptional({ description: 'Sync across dual cloud regions.' })
  @IsOptional()
  @IsBoolean()
  dualCloudSync?: boolean;

  @ApiPropertyOptional({ description: 'Include full audit logs in backup image.' })
  @IsOptional()
  @IsBoolean()
  includeAuditLogs?: boolean;

  @ApiPropertyOptional({ description: 'Audit reason memo.' })
  @IsOptional()
  @IsString()
  @MinLength(5)
  @MaxLength(255)
  reason?: string;
}
