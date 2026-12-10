// RESPONSIBILITY: Validated DTOs for manager fee collection.
// FLOW: ManagerFinanceCollectFeeCommandController | ManagerFinanceCollectFeeQueryController | ManagerFinanceCollectFeeRepository | ManagerFinanceCollectFeeService -> ManagerCollectFeeLookupQueryDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import { MANAGER_COLLECT_FEE_PAYMENT_MODES } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-constants/manager-finance-collect-fee.constants.js';

export class ManagerCollectFeeLookupQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  q?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;
}

export class CreateManagerCollectFeeDto {
  @ApiProperty()
  @IsUUID('4')
  memberId!: string;

  @ApiProperty({ minimum: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  amountMinor!: number;

  @ApiPropertyOptional({ minimum: 0 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  lateFeeMinor?: number;

  @ApiProperty({ enum: MANAGER_COLLECT_FEE_PAYMENT_MODES })
  @IsIn(MANAGER_COLLECT_FEE_PAYMENT_MODES)
  mode!: (typeof MANAGER_COLLECT_FEE_PAYMENT_MODES)[number];

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  couponId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  txnId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  receivedBy?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remark?: string;
}
