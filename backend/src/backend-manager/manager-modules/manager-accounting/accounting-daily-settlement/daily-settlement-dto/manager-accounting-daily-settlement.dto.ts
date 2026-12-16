// RESPONSIBILITY: Validated DTOs for manager daily cash settlements.
// FLOW: HTTP payload/query -> ManagerDailySettlementQueryDto | SettleManagerShiftDto -> Controller -> Service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsOptional, IsString, IsUUID, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

const SETTLEMENT_STATUS_VALUES = ['PENDING', 'SUBMITTED', 'APPROVED', 'SETTLED', 'VARIANCE'] as const;

export class ManagerDailySettlementQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  date?: string;

  @ApiPropertyOptional({ enum: SETTLEMENT_STATUS_VALUES })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  @IsIn(SETTLEMENT_STATUS_VALUES)
  status?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class SettleManagerShiftDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  settlementDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  managerId?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  managerName?: string;

  @ApiPropertyOptional({ minimum: 0 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  openingCashMinor?: number;

  @ApiProperty({ minimum: 0 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  actualHandoverCashMinor!: number;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  bankDepositSlipUrl?: string;

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  bankReferenceNumber?: string;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  managerNotes?: string;
}
