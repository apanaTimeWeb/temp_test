// RESPONSIBILITY: Validated query parameter DTOs for daily settlement list, KPI, and detail endpoints (Rule 3, Rule 17, Rule 94, Rule 117).
// FLOW: AdminAccountingDailySettlementQueryController -> query DTO -> Service

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import { ADMIN_ACCOUNTING_SETTLEMENT_STATUSES } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-constants/admin-accounting-daily-settlement.constants.js';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export class AdminAccountingDailySettlementListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ enum: ADMIN_ACCOUNTING_SETTLEMENT_STATUSES })
  @IsOptional()
  @IsIn(ADMIN_ACCOUNTING_SETTLEMENT_STATUSES)
  declare status?: 'PENDING_APPROVAL' | 'APPROVED' | 'DISCREPANCY_FLAGGED';

  @ApiPropertyOptional({ example: '2026-11-01' })
  @IsOptional()
  @IsString()
  @Matches(ISO_DATE_RE, { message: 'startDate must be formatted as YYYY-MM-DD.' })
  declare startDate?: string;

  @ApiPropertyOptional({ example: '2026-11-30' })
  @IsOptional()
  @IsString()
  @Matches(ISO_DATE_RE, { message: 'endDate must be formatted as YYYY-MM-DD.' })
  declare endDate?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  declare format?: 'json' | 'rag';

  @ApiPropertyOptional({ example: '' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare search?: string;
}

export class AdminAccountingDailySettlementKpisQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ example: '2026-11-01' })
  @IsOptional()
  @IsString()
  @Matches(ISO_DATE_RE, { message: 'startDate must be formatted as YYYY-MM-DD.' })
  declare startDate?: string;

  @ApiPropertyOptional({ example: '2026-11-30' })
  @IsOptional()
  @IsString()
  @Matches(ISO_DATE_RE, { message: 'endDate must be formatted as YYYY-MM-DD.' })
  declare endDate?: string;

  @ApiPropertyOptional({ example: '' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare search?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  declare format?: 'json' | 'rag';
}

export class AdminAccountingDailySettlementDetailQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  declare format?: 'json' | 'rag';
}
