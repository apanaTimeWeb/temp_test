// RESPONSIBILITY: Request query DTO for seat gap & revenue loss reports (Rule 3, Rule 37, Rule 116).
// FLOW: AdminAccountingSeatGapReportQueryController -> AdminAccountingSeatGapReportQueryDto -> Service

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export class AdminAccountingSeatGapReportQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  declare shift?: string;

  @ApiPropertyOptional({ enum: ['all', 'vacant', 'maintenance'] })
  @IsOptional()
  @IsIn(['all', 'vacant', 'maintenance'])
  declare status?: 'all' | 'vacant' | 'maintenance';

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare search?: string;

  @ApiPropertyOptional({ example: '2026-12-01', description: 'Business start date (YYYY-MM-DD, Rule 71).' })
  @IsOptional()
  @IsString()
  @Matches(ISO_DATE_RE, { message: 'startDate must be formatted as YYYY-MM-DD.' })
  declare startDate?: string;

  @ApiPropertyOptional({ example: '2026-12-31', description: 'Business end date (YYYY-MM-DD, Rule 71).' })
  @IsOptional()
  @IsString()
  @Matches(ISO_DATE_RE, { message: 'endDate must be formatted as YYYY-MM-DD.' })
  declare endDate?: string;

  @ApiPropertyOptional({ enum: ['today', 'week', 'month', 'last_30_days'], description: 'Preset range resolved in tenant_tz with Monday-start ISO week (ignored if startDate/endDate supplied).' })
  @IsOptional()
  @IsIn(['today', 'week', 'month', 'last_30_days'])
  declare range?: 'today' | 'week' | 'month' | 'last_30_days';

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  declare format?: 'json' | 'rag';

  @ApiPropertyOptional({ example: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  declare page?: number;

  @ApiPropertyOptional({ example: 500, minimum: 1, maximum: 500 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  declare limit?: number;
}
