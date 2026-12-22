// RESPONSIBILITY: Request DTO for toggling a superadmin backup schedule explicitly or flipping its current state.
// FLOW: HTTP PATCH /schedules/:id/toggle -> SuperadminValidationPipe -> SuperadminBackupOperationsScheduleToggleRequestDto

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';

/** Optional body DTO allowing idempotent explicit toggle state on backup schedules. */
export class SuperadminBackupOperationsScheduleToggleRequestDto {
  @ApiPropertyOptional({ description: 'Explicit target active state (idempotent when supplied).' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Alias for isActive.' })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}
