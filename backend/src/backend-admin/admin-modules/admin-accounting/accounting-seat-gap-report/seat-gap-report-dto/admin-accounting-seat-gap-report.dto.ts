// RESPONSIBILITY: Request query DTO for seat gap & revenue loss reports (Rule 3, Rule 37, Rule 116).
// FLOW: AdminAccountingSeatGapReportQueryController -> AdminAccountingSeatGapReportQueryDto -> AdminAccountingSeatGapReportService

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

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

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  declare format?: 'json' | 'rag';
}
