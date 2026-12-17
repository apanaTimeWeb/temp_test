// RESPONSIBILITY: Validated DTOs for manager fee collection.
// FLOW: ManagerFinanceCollectFeeCommandController | ManagerFinanceCollectFeeQueryController | ManagerFinanceCollectFeeRepository | ManagerFinanceCollectFeeService -> ManagerCollectFeeLookupQueryDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import { MANAGER_COLLECT_FEE_PAYMENT_MODES } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-constants/manager-finance-collect-fee.constants.js';

export class ManagerCollectFeeLookupQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class ManagerCollectFeeValidateCouponQueryDto {
  @ApiProperty({ example: 'DIS-100', minLength: 1, maxLength: 40 })
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  code!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  memberId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional({ minimum: 0, maximum: 1000000000 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000000000)
  amountMinor?: number;
}

export class CreateManagerCollectFeeDto {
  @ApiProperty()
  @IsUUID('4')
  memberId!: string;

  @ApiProperty({ minimum: 1, maximum: 1000000000 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000000000)
  amountMinor!: number;

  @ApiPropertyOptional({ minimum: 0, maximum: 1000000000 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000000000)
  lateFeeMinor?: number;

  @ApiProperty({ enum: MANAGER_COLLECT_FEE_PAYMENT_MODES })
  @IsIn(MANAGER_COLLECT_FEE_PAYMENT_MODES)
  mode!: (typeof MANAGER_COLLECT_FEE_PAYMENT_MODES)[number];

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  couponId?: string;

  @ApiPropertyOptional({ maxLength: 40 })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  couponCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(128)
  txnId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  receivedBy?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  remark?: string;
}
