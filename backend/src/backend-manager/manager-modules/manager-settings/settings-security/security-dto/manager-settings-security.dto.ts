// RESPONSIBILITY: Validated DTOs for manager security settings.
// FLOW: ManagerSettingsSecurityCommandController | ManagerSettingsSecurityQueryController | ManagerSettingsSecurityRepository | ManagerSettingsSecurityService -> ManagerSettingsSecurityQueryDto

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerSettingsSecurityQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;
}

export class UpdateManagerSecurityPolicyDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  mfaRequired?: boolean;

  @ApiPropertyOptional({ minimum: 5, maximum: 1440 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(1440)
  sessionTimeoutMinutes?: number;
}
