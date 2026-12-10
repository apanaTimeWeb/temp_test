// RESPONSIBILITY: Validated DTOs for manager fines and payments.
// FLOW: ManagerFinanceFinesPaymentsCommandController | ManagerFinanceFinesPaymentsQueryController | ManagerFinanceFinesPaymentsRepository | ManagerFinanceFinesPaymentsService -> ManagerFinesPaymentsQueryDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerFinesPaymentsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status?: string;
}

export class WaiveManagerFineDto {
  @ApiPropertyOptional({ minimum: 0 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  waiveAmountMinor?: number;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  reason!: string;
}

export class CollectManagerFineDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  mode!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remark?: string;
}
