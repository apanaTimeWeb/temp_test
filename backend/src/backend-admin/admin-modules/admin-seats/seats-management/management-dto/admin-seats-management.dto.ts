// RESPONSIBILITY: Request DTOs for seats management (Rule 37, Rule 116).
// FLOW: controllers | services -> admin-seats-management.dto.ts

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsString, IsUUID, Matches, MaxLength, MinLength, ValidateIf } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import {
  SEAT_FORMAT_VALUES,
  SEAT_ISO_DATE_RE,
  SEAT_STATUS_VALUES,
} from '@/backend-admin/admin-modules/admin-seats/seats-management/management-constants/admin-seats-management.constants.js';

export class AdminSeatsCreateRequestDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare branchId: string;

  @ApiProperty({ example: 'A-01', minLength: 1, maxLength: 32 })
  @IsString()
  @MinLength(1)
  @MaxLength(32)
  declare seatCode: string;

  @ApiPropertyOptional({ example: 'Ground Floor', maxLength: 64 })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  declare zoneLabel?: string;

  @ApiPropertyOptional({ example: 'Ground Floor', maxLength: 64, description: 'Alias for zoneLabel' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  declare floorLabel?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare shiftId?: string;

  @ApiPropertyOptional({ enum: SEAT_STATUS_VALUES, default: 'FREE' })
  @IsOptional()
  @IsIn(SEAT_STATUS_VALUES)
  declare status?: (typeof SEAT_STATUS_VALUES)[number];

  @ApiPropertyOptional({ maxLength: 255, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  declare maintenanceNote?: string | null;
}

export class AdminSeatsUpdateRequestDto {
  @ApiPropertyOptional({ maxLength: 32 })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(32)
  declare seatCode?: string;

  @ApiPropertyOptional({ maxLength: 64, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  declare zoneLabel?: string | null;

  @ApiPropertyOptional({ maxLength: 64, nullable: true, description: 'Alias for zoneLabel' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  declare floorLabel?: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsUUID()
  declare shiftId?: string | null;

  @ApiPropertyOptional({ enum: SEAT_STATUS_VALUES })
  @IsOptional()
  @IsIn(SEAT_STATUS_VALUES)
  declare status?: (typeof SEAT_STATUS_VALUES)[number];

  @ApiPropertyOptional({ maxLength: 255, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  declare maintenanceNote?: string | null;

  @ApiPropertyOptional({ example: '2026-11-01' })
  @IsOptional()
  @Matches(SEAT_ISO_DATE_RE, { message: 'lastMaintenanceDate must be YYYY-MM-DD' })
  declare lastMaintenanceDate?: string;
}

export class AdminSeatsManagementListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ enum: SEAT_STATUS_VALUES })
  @IsOptional()
  @IsIn(SEAT_STATUS_VALUES)
  declare status?: (typeof SEAT_STATUS_VALUES)[number];

  @ApiPropertyOptional({ enum: SEAT_FORMAT_VALUES })
  @IsOptional()
  @IsIn(SEAT_FORMAT_VALUES)
  declare format?: (typeof SEAT_FORMAT_VALUES)[number];

  @ApiPropertyOptional({ example: '' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare search?: string;
}
