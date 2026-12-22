// RESPONSIBILITY: Request query DTO for accounting financial P&L reports (Rule 3, Rule 37, Rule 116).
// FLOW: AdminAccountingFinancialReportsQueryController -> AdminAccountingFinancialReportQueryDto -> Service

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsString, IsUUID, Matches } from 'class-validator';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export class AdminAccountingFinancialReportQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ example: '2026-11-01', description: 'Business start date (YYYY-MM-DD, Rule 71).' })
  @IsOptional()
  @IsString()
  @Matches(ISO_DATE_RE, { message: 'startDate must be formatted as YYYY-MM-DD.' })
  declare startDate?: string;

  @ApiPropertyOptional({ example: '2026-11-30', description: 'Business end date (YYYY-MM-DD, Rule 71).' })
  @IsOptional()
  @IsString()
  @Matches(ISO_DATE_RE, { message: 'endDate must be formatted as YYYY-MM-DD.' })
  declare endDate?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  declare format?: 'json' | 'rag';
}
