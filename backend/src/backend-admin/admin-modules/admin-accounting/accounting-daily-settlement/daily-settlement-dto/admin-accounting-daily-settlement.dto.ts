// RESPONSIBILITY: Request DTOs for daily settlements (Rule 37, Rule 116).
// FLOW: AdminAccountingDailySettlementCommandController | AdminAccountingDailySettlementQueryController | AdminAccountingDailySettlementService -> AdminAccountingDailySettlementCreateDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsDateString, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, MaxLength, Min, MinLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class AdminAccountingDailySettlementCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare branchId: string;

  @ApiProperty({ example: '2026-11-01' })
  @IsDateString()
  declare settlementDate: string;

  @ApiProperty({ example: 'Morning Shift', maxLength: 80 })
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  declare shiftName: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare managerId: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare managerName?: string;

  @ApiProperty({ minimum: 0 })
  @IsInt()
  @Min(0)
  declare openingCashMinor: number;

  @ApiProperty({ minimum: 0 })
  @IsInt()
  @Min(0)
  declare cashCollectedMinor: number;

  @ApiProperty({ minimum: 0 })
  @IsInt()
  @Min(0)
  declare upiCollectedMinor: number;

  @ApiProperty({ minimum: 0 })
  @IsInt()
  @Min(0)
  declare expensesPaidMinor: number;

  @ApiProperty({ minimum: 0 })
  @IsInt()
  @Min(0)
  declare actualHandoverCashMinor: number;

  @ApiPropertyOptional({ default: 'INR' })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z]{3}$/)
  declare currency?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  declare bankDepositSlipUrl?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare bankReferenceNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  declare managerNotes?: string;
}

export class AdminAccountingDailySettlementVerifyDto {
  @ApiPropertyOptional({ enum: ['APPROVED', 'DISCREPANCY_FLAGGED'] })
  @IsOptional()
  @IsIn(['APPROVED', 'DISCREPANCY_FLAGGED'])
  declare status?: 'APPROVED' | 'DISCREPANCY_FLAGGED';

  @ApiPropertyOptional({ enum: ['DEDUCT_SALARY', 'CARRY_FORWARD', 'IMMEDIATE_DEPOSIT', 'WRITE_OFF'] })
  @IsOptional()
  @IsIn(['DEDUCT_SALARY', 'CARRY_FORWARD', 'IMMEDIATE_DEPOSIT', 'WRITE_OFF'])
  declare resolutionAction?: 'DEDUCT_SALARY' | 'CARRY_FORWARD' | 'IMMEDIATE_DEPOSIT' | 'WRITE_OFF';

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  declare approvedBy?: string;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  declare verifiedCashAmount?: number;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  declare discrepancyReason?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  declare adminNotes?: string;
}

export class AdminAccountingDailySettlementListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ enum: ['PENDING_APPROVAL', 'APPROVED', 'DISCREPANCY_FLAGGED'] })
  @IsOptional()
  @IsIn(['PENDING_APPROVAL', 'APPROVED', 'DISCREPANCY_FLAGGED'])
  declare status?: 'PENDING_APPROVAL' | 'APPROVED' | 'DISCREPANCY_FLAGGED';

  @ApiPropertyOptional({ example: '2026-11-01' })
  @IsOptional()
  @IsDateString()
  declare startDate?: string;

  @ApiPropertyOptional({ example: '2026-11-30' })
  @IsOptional()
  @IsDateString()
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
