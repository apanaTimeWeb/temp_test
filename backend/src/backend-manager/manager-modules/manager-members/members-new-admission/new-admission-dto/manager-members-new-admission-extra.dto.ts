// RESPONSIBILITY: Validated DTOs for manager new member admission.
// FLOW: controllers/services -> ManagerNewAdmissionOptionsQueryDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerNewAdmissionOptionsQueryDto extends PaginationQueryDto {
  @ApiProperty()
  @IsUUID('4')
  branchId!: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class ManagerNewAdmissionValidateCouponQueryDto {
  @ApiProperty({ example: 'DIS-100', minLength: 1, maxLength: 40 })
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  code!: string;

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
