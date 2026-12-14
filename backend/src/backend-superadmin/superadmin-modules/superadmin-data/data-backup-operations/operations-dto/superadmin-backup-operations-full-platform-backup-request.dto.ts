// RESPONSIBILITY: Request DTO for triggering a superadmin backup operation.
// FLOW: HTTP POST -> SuperadminValidationPipe -> SuperadminBackupOperationsFullPlatformBackupRequestDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsUUID } from 'class-validator';

import {
  SUPERADMIN_BACKUP_SCOPES,
  type SuperadminBackupScope,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-constants/superadmin-backup-operations-constants.js';

/**
 * Request body DTO for triggering a platform-full or tenant-snapshot backup operation.
 */
export class SuperadminBackupOperationsFullPlatformBackupRequestDto {
  @ApiProperty({ enum: SUPERADMIN_BACKUP_SCOPES, example: 'PLATFORM_FULL' })
  @IsIn(SUPERADMIN_BACKUP_SCOPES)
  scope!: SuperadminBackupScope;

  @ApiPropertyOptional({
    description: 'Required library UUID when scope is TENANT_SNAPSHOT.',
    example: '00000000-0000-4000-8000-000000000001',
  })
  @IsOptional()
  @IsUUID()
  libraryId?: string;
}
