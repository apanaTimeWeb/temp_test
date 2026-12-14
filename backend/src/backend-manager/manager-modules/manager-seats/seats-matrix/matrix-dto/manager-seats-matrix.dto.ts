// RESPONSIBILITY: Validated DTOs for manager seats matrix queries and allocation commands.
// FLOW: ManagerSeatsMatrixCommandController | ManagerSeatsMatrixQueryController | ManagerSeatsMatrixRepository | ManagerSeatsMatrixRepositoryBase | +1 more -> ManagerSeatsMatrixQueryDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class ManagerSeatsMatrixQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  shiftId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class AllocateManagerSeatDto {
  @ApiProperty()
  @IsUUID('4')
  branchId!: string;

  @ApiProperty()
  @IsUUID('4')
  seatId!: string;

  @ApiProperty()
  @IsUUID('4')
  memberId!: string;

  @ApiProperty()
  @IsUUID('4')
  shiftId!: string;

  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  reason?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 3650 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(3650)
  durationDays?: number;
}
