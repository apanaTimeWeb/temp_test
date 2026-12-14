// RESPONSIBILITY: Validated query DTO with Swagger metadata for dashboard overview.
// FLOW: AdminDashboardOverviewQueryController -> AdminDashboardOverviewQueryDto -> AdminDashboardOverviewService

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class AdminDashboardOverviewQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ example: 'rag' })
  @IsOptional()
  @IsString()
  @MaxLength(16)
  format?: string;
}
