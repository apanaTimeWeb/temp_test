// RESPONSIBILITY: Validated DTOs for manager members alumni records.
// FLOW: ManagerMembersAlumniCommandController | ManagerMembersAlumniQueryController | ManagerMembersAlumniRepository | ManagerMembersAlumniService -> ManagerMembersAlumniListQueryDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsDateString, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerMembersAlumniListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;
}

export class CreateManagerAlumniRecordDto {
  @ApiProperty()
  @IsUUID('4')
  memberId!: string;

  @ApiProperty()
  @IsDateString()
  leftDate!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  duration!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  exam!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  currentStatus!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  designation?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  testimonial?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  depositSettlementStatus?: string;

  @ApiPropertyOptional({ minimum: 0 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  depositAmountMinor?: number;
}
