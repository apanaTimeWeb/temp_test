// RESPONSIBILITY: Request DTOs for seat matrix queries, status toggles, allocation, and shifts.
// FLOW: controllers | services -> admin-seats-matrix.dto.ts

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsString, IsUUID, Matches, MaxLength, MinLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import {
  SEAT_MATRIX_CREATE_STATUS_VALUES,
  SEAT_MATRIX_ISO_DATE_RE,
  SEAT_MATRIX_STATUS_VALUES,
} from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-constants/admin-seats-matrix.constants.js';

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

  @ApiProperty({ minLength: 1, maxLength: 32 })
  @IsString()
  @MinLength(1)
  @MaxLength(32)
  declare seatCode: string;

  @ApiPropertyOptional({ maxLength: 60 })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  declare zoneLabel?: string;

  @ApiPropertyOptional({ enum: SEAT_MATRIX_CREATE_STATUS_VALUES })
  @IsOptional()
  @IsIn(SEAT_MATRIX_CREATE_STATUS_VALUES)
  declare status?: (typeof SEAT_MATRIX_CREATE_STATUS_VALUES)[number];
}

export class AdminSeatsMatrixAllocateSeatDto {
  @ApiProperty({ minLength: 1, maxLength: 120 })
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  declare studentName: string;

  @ApiPropertyOptional({ maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  declare smartId?: string;

  @ApiPropertyOptional({ maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  @Matches(/^[0-9+\-\s()]{7,32}$/, { message: 'phone must contain 7 to 32 valid phone characters' })
  declare phone?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare shiftId?: string;

  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  declare shiftName?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare planId?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare planName?: string;

  @ApiPropertyOptional({ maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  declare lockerCode?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @Matches(SEAT_MATRIX_ISO_DATE_RE, { message: 'expiryDate must be YYYY-MM-DD' })
  declare expiryDate?: string;
}

export class AdminSeatsMatrixUpdateShiftDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare shiftId?: string;

  @ApiProperty({ minLength: 1, maxLength: 80 })
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  declare shiftName: string;
}

export class AdminSeatsMatrixListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  declare format?: 'json' | 'rag';
}
