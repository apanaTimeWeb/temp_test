// RESPONSIBILITY: Validated DTOs for manager member subscriptions.
// FLOW: ManagerFinanceSubscriptionsCommandController | ManagerFinanceSubscriptionsQueryController | ManagerFinanceSubscriptionsRepository | ManagerFinanceSubscriptionsService -> ManagerFinanceSubscriptionsQueryDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerFinanceSubscriptionsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  memberId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(32)
  status?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class CancelManagerSubscriptionDto {
  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  reason?: string;
}

export class RenewManagerSubscriptionDto {
  @ApiProperty({ minimum: 1, maximum: 36 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(36)
  months!: number;

  @ApiProperty({ minimum: 1, maximum: 1000000000 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000000000)
  amountPaidMinor!: number;

  @ApiPropertyOptional({ minimum: 0, maximum: 1000000000 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000000000)
  discountMinor?: number;

  @ApiProperty({ maxLength: 32 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  paymentMode!: string;

  @ApiPropertyOptional({ maxLength: 128 })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  referenceNo?: string;
}

export class UpgradeManagerSubscriptionDto {
  @ApiProperty({ maxLength: 120 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  newPlanName!: string;

  @ApiProperty({ maxLength: 60 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  newShiftName!: string;

  @ApiProperty({ minimum: 0, maximum: 1000000000 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(1000000000)
  netPayableMinor!: number;

  @ApiPropertyOptional({ maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  paymentMode?: string;
}
