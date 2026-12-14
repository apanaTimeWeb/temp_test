// RESPONSIBILITY: Request DTOs for seats management (Rule 37, Rule 116).
// FLOW: AdminSeatsManagementCommandController | AdminSeatsManagementService -> AdminSeatsCreateRequestDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsDateString, IsIn, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

const SEAT_STATUS_VALUES = ['FREE', 'OCCUPIED', 'EXPIRING', 'MAINTENANCE', 'BROKEN'] as const;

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

  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  declare maintenanceNote?: string;
}

export class AdminSeatsUpdateRequestDto {
  @ApiPropertyOptional({ maxLength: 32 })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(32)
  declare seatCode?: string;

  @ApiPropertyOptional({ maxLength: 64 })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  declare zoneLabel?: string;

  @ApiPropertyOptional({ maxLength: 64, description: 'Alias for zoneLabel' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  declare floorLabel?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare shiftId?: string;

  @ApiPropertyOptional({ enum: SEAT_STATUS_VALUES })
  @IsOptional()
  @IsIn(SEAT_STATUS_VALUES)
  declare status?: (typeof SEAT_STATUS_VALUES)[number];

  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  declare maintenanceNote?: string;

  @ApiPropertyOptional({ example: '2026-11-01' })
  @IsOptional()
  @IsDateString()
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

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @MaxLength(16)
  declare format?: string;
  @ApiPropertyOptional({ example: '' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;
}
