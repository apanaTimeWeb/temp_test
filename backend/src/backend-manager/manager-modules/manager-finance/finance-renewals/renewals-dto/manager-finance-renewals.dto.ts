// RESPONSIBILITY: Validated DTOs for manager membership renewals.
// FLOW: ManagerFinanceRenewalsCommandController | ManagerFinanceRenewalsQueryController | ManagerFinanceRenewalsRepository | ManagerFinanceRenewalsService -> ManagerFinanceRenewalsListQueryDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerFinanceRenewalsListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional({ default: 14, minimum: 1 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  daysAhead?: number;
}

export class RenewManagerMemberDto {
  @ApiProperty()
  @IsUUID('4')
  planId!: string;

  @ApiProperty({ minimum: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  amountPaidMinor!: number;

  @ApiPropertyOptional({ minimum: 0 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  discountMinor?: number;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  paymentMode!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remark?: string;
}
