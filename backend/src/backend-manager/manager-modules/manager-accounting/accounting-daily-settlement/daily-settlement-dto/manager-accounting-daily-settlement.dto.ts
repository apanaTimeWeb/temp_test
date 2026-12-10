// RESPONSIBILITY: Validated DTOs for manager daily cash settlements.
// FLOW: ManagerAccountingDailySettlementCommandController | ManagerAccountingDailySettlementQueryController | ManagerAccountingDailySettlementRepository | ManagerAccountingDailySettlementRepositoryBase | +1 more -> ManagerDailySettlementQueryDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsDateString, IsInt, IsOptional, IsString, IsUUID, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerDailySettlementQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  date?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status?: string;
}

export class SettleManagerShiftDto {
  @ApiProperty()
  @IsUUID('4')
  branchId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  settlementDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  managerId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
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

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  bankDepositSlipUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  bankReferenceNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  managerNotes?: string;
}
