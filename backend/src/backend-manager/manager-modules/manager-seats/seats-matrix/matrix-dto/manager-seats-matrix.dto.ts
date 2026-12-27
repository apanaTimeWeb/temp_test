// RESPONSIBILITY: Validated and sanitized DTOs aligned with live PG widths for manager seats matrix (<= 150L).
// FLOW: HTTP controllers -> ValidationPipe -> manager-seats-matrix.dto.ts -> service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';
import {
  MANAGER_SEATS_MATRIX_MAX_REASON_LEN,
  MANAGER_SEATS_MATRIX_WRITE_STATUSES,
  type ManagerSeatMatrixWriteStatus,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-constants/manager-seats-matrix.constants.js';

function cleanInputString(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  return value.replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replaceAll(/<[^>]*>/g, '').trim();
}

export class ManagerSeatsMatrixQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() branchId?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() shiftId?: string;
  @ApiPropertyOptional({ enum: ['json', 'rag'] }) @IsOptional() @IsIn(['json', 'rag']) format?: 'json' | 'rag';
  @ApiPropertyOptional({ maxLength: 100 }) @Transform(({ value }) => cleanInputString(value)) @IsOptional() @IsString() @MaxLength(100) search?: string;
}

export class AllocateManagerSeatDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() branchId?: string;
  @ApiProperty() @IsUUID() seatId!: string;
  @ApiProperty() @IsUUID() memberId!: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() shiftId?: string;
  @ApiPropertyOptional({ maxLength: 80 }) @Transform(({ value }) => cleanInputString(value)) @IsOptional() @IsString() @MaxLength(80) shiftName?: string;
  @ApiPropertyOptional({ maxLength: MANAGER_SEATS_MATRIX_MAX_REASON_LEN }) @Transform(({ value }) => cleanInputString(value)) @IsOptional() @IsString() @MaxLength(MANAGER_SEATS_MATRIX_MAX_REASON_LEN) reason?: string;
  @ApiPropertyOptional({ minimum: 1, maximum: 3650 }) @Type(() => Number) @IsOptional() @IsInt() @Min(1) @Max(3650) durationDays?: number;
}

export class CreateManagerMatrixSeatDto {
  @ApiProperty({ maxLength: 32 }) @Transform(({ value }) => cleanInputString(value)) @IsString() @IsNotEmpty() @MaxLength(32) seatCode!: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() branchId?: string;
  @ApiPropertyOptional({ maxLength: 64 }) @Transform(({ value }) => cleanInputString(value)) @IsOptional() @IsString() @MaxLength(64) wing?: string;
  @ApiPropertyOptional({ enum: MANAGER_SEATS_MATRIX_WRITE_STATUSES }) @IsOptional() @IsIn(MANAGER_SEATS_MATRIX_WRITE_STATUSES) status?: ManagerSeatMatrixWriteStatus;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() socketAvailable?: boolean;
}

export class UpdateManagerMatrixSeatDto {
  @ApiPropertyOptional({ enum: MANAGER_SEATS_MATRIX_WRITE_STATUSES }) @IsOptional() @IsIn(MANAGER_SEATS_MATRIX_WRITE_STATUSES) status?: ManagerSeatMatrixWriteStatus;
  @ApiPropertyOptional({ maxLength: 64 }) @Transform(({ value }) => cleanInputString(value)) @IsOptional() @IsString() @MaxLength(64) wing?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() socketAvailable?: boolean;
  @ApiPropertyOptional({ maxLength: 255 }) @Transform(({ value }) => cleanInputString(value)) @IsOptional() @IsString() @MaxLength(255) maintenanceNote?: string;
}

export class SwapManagerMatrixSeatsDto {
  @ApiProperty() @IsUUID() sourceSeatId!: string;
  @ApiProperty() @IsUUID() targetSeatId!: string;
  @ApiPropertyOptional({ maxLength: MANAGER_SEATS_MATRIX_MAX_REASON_LEN }) @Transform(({ value }) => cleanInputString(value)) @IsOptional() @IsString() @MaxLength(MANAGER_SEATS_MATRIX_MAX_REASON_LEN) reason?: string;
}
