// RESPONSIBILITY: Request query DTO for accounting financial P&L reports (Rule 3, Rule 37, Rule 116).
// FLOW: AdminAccountingFinancialReportsQueryController -> AdminAccountingFinancialReportQueryDto -> AdminAccountingFinancialReportsService

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsDateString, IsIn, IsOptional, IsUUID } from 'class-validator';

export class AdminAccountingFinancialReportQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ example: '2026-11-01', description: 'YYYY-MM-DD' })
  @IsOptional()
  @IsDateString()
  declare startDate?: string;

  @ApiPropertyOptional({ example: '2026-11-30', description: 'YYYY-MM-DD' })
  @IsOptional()
  @IsDateString()
  declare endDate?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  declare format?: 'json' | 'rag';
}
