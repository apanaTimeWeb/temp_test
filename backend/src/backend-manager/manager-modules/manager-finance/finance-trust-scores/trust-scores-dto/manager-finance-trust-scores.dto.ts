// RESPONSIBILITY: Validated query DTO for manager member trust scores.
// FLOW: ManagerFinanceTrustScoresQueryController | ManagerFinanceTrustScoresRepository | ManagerFinanceTrustScoresService -> ManagerTrustScoresQueryDto

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsOptional, IsString, IsUUID } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerTrustScoresQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  badge?: string;
}
