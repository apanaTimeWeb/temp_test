// RESPONSIBILITY: Request DTO for updating seat status from matrix view.
// FLOW: AdminSeatsMatrixCommandController | AdminSeatsMatrixQueryController | AdminSeatsMatrixService -> AdminSeatsMatrixStatusUpdateDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

const SEAT_MATRIX_STATUS_VALUES = ['FREE', 'OCCUPIED', 'EXPIRING', 'MAINTENANCE', 'BROKEN'] as const;

export class AdminSeatsMatrixStatusUpdateDto {
  @ApiProperty({ enum: SEAT_MATRIX_STATUS_VALUES })
  @IsIn(SEAT_MATRIX_STATUS_VALUES)
  declare status: (typeof SEAT_MATRIX_STATUS_VALUES)[number];
}

export class AdminSeatsMatrixCreateSeatDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiProperty({ minLength: 1, maxLength: 40 })
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  declare seatCode: string;

  @ApiPropertyOptional({ maxLength: 60 })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  declare zoneLabel?: string;
}

export class AdminSeatsMatrixListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ enum: ['rag'] })
  @IsOptional()
  @IsIn(['rag'])
  declare format?: 'rag';
}
