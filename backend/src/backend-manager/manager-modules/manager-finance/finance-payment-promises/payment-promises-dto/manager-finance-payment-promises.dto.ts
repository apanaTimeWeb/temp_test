// RESPONSIBILITY: Validated DTOs for manager payment promises.
// FLOW: ManagerFinancePaymentPromisesCommandController | ManagerFinancePaymentPromisesQueryController | ManagerFinancePaymentPromisesRepository | ManagerFinancePaymentPromisesService -> ManagerPaymentPromisesQueryDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerPaymentPromisesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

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

export class CreateManagerPaymentPromiseDto {
  @ApiProperty()
  @IsUUID('4')
  memberId!: string;

  @ApiProperty({ minimum: 1, maximum: 1000000000 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000000000)
  promisedAmountMinor!: number;

  @ApiProperty()
  @IsDateString()
  expectedDate!: string;

  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  notes?: string;
}

export class UpdateManagerPaymentPromiseDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  expectedDate?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 1000000000 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1000000000)
  promisedAmountMinor?: number;

  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  notes?: string;
}
