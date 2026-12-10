// RESPONSIBILITY: Validated DTOs for manager payment promises.
// FLOW: ManagerFinancePaymentPromisesCommandController | ManagerFinancePaymentPromisesQueryController | ManagerFinancePaymentPromisesRepository | ManagerFinancePaymentPromisesService -> ManagerPaymentPromisesQueryDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsDateString, IsInt, IsOptional, IsString, IsUUID, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerPaymentPromisesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status?: string;
}

export class CreateManagerPaymentPromiseDto {
  @ApiProperty()
  @IsUUID('4')
  memberId!: string;

  @ApiProperty({ minimum: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  promisedAmountMinor!: number;

  @ApiProperty()
  @IsDateString()
  expectedDate!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateManagerPaymentPromiseDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  expectedDate?: string;

  @ApiPropertyOptional({ minimum: 1 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  promisedAmountMinor?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}
