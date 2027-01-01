// RESPONSIBILITY: Request DTOs for shifts management (Rule 37, Rule 116).
// FLOW: AdminShiftsManagementCommandController | AdminShiftsManagementService -> AdminShiftsCreateRequestDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsInt, IsISO4217CurrencyCode, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

import { ADMIN_SHIFTS_MANAGEMENT_DEFAULT_CURRENCY } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-constants/admin-shifts-management.constants.js';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class AdminShiftsCreateRequestDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare branchId: string;

  @ApiProperty({ example: 'Morning Shift', minLength: 2, maxLength: 80 })
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  declare name: string;

  @ApiProperty({ example: '06:00' })
  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  declare startTime: string;

  @ApiProperty({ example: '12:00' })
  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  declare endTime: string;

  @ApiProperty({ example: 150000, description: 'Monthly fee in minor units (paise)' })
  @IsInt()
  @Min(0)
  @Max(1_000_000_000)
  declare monthlyFeeMinor: number;

  @ApiPropertyOptional({ default: ADMIN_SHIFTS_MANAGEMENT_DEFAULT_CURRENCY })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z]{3}$/)
  @IsISO4217CurrencyCode({ message: 'currency must be a valid ISO-4217 currency code' })
  declare currency?: string;

  @ApiPropertyOptional({ default: 0, minimum: 0, maximum: 5000, description: '0 = auto (use branch physical seats); >0 = optional custom slot cap' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(5000)
  declare capacity?: number;
}

export class AdminShiftsUpdateRequestDto {
  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  declare name?: string;

  @ApiPropertyOptional({ example: '06:00' })
  @IsOptional()
  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  declare startTime?: string;

  @ApiPropertyOptional({ example: '12:00' })
  @IsOptional()
  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  declare endTime?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1_000_000_000)
  declare monthlyFeeMinor?: number;

  @ApiPropertyOptional({ minimum: 0, maximum: 5000, description: '0 = auto (use branch physical seats); >0 = optional custom slot cap' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(5000)
  declare capacity?: number;

  @ApiPropertyOptional({ enum: ['ACTIVE', 'INACTIVE'] })
  @IsOptional()
  @IsIn(['ACTIVE', 'INACTIVE'])
  declare status?: 'ACTIVE' | 'INACTIVE';
}

export class AdminShiftsManagementListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  declare format?: 'json' | 'rag';
}
