// RESPONSIBILITY: DTOs for lockers matrix CRUD & allotment (Rule 37, Rule 116).
// FLOW: AdminLockersMatrixCommandController | AdminLockersMatrixQueryController | AdminLockersMatrixService -> AdminLockersCreateDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsBoolean, IsDateString, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, MaxLength, Min, MinLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export class AdminLockersCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare branchId: string;

  @ApiProperty({ example: 'L-01', minLength: 1, maxLength: 32 })
  @IsString()
  @MinLength(1)
  @MaxLength(32)
  declare lockerCode: string;
}

export class AdminLockersUpdateDto {
  @ApiPropertyOptional({ enum: ['FREE', 'OCCUPIED', 'MAINTENANCE', 'EXPIRED', 'UNKNOWN'] })
  @IsOptional()
  @IsIn(['FREE', 'OCCUPIED', 'MAINTENANCE', 'EXPIRED', 'UNKNOWN'])
  declare status?: 'FREE' | 'OCCUPIED' | 'MAINTENANCE' | 'EXPIRED' | 'UNKNOWN';

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare allottedMemberId?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare studentName?: string;

  @ApiPropertyOptional({ maxLength: 40 })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  declare smartId?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare allottedByManager?: string;

  @ApiPropertyOptional({ example: '2026-11-01' })
  @IsOptional()
  @IsDateString()
  declare allottedDate?: string;

  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @IsDateString()
  declare expiryDate?: string;

  @ApiPropertyOptional({ maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  declare keyNumber?: string;

  @ApiPropertyOptional({ maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  declare seatNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  declare lostKeyReported?: boolean;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  declare lostKeyFineMinor?: number;
}

export class AdminLockersUpsertPolicyDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiProperty({ example: 20000 })
  @IsInt()
  @Min(0)
  declare monthlyRentMinor: number;

  @ApiProperty({ example: 50000 })
  @IsInt()
  @Min(0)
  declare securityDepositMinor: number;

  @ApiProperty({ example: 15000 })
  @IsInt()
  @Min(0)
  declare lostKeyFeeMinor: number;

  @ApiProperty({ example: 2000 })
  @IsInt()
  @Min(0)
  declare lateFeePerDayMinor: number;

  @ApiPropertyOptional({ default: 'INR' })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z]{3}$/)
  declare currency?: string;
}

export class AdminLockersPolicyQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;
}

export class AdminLockersMatrixListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ enum: ['FREE', 'OCCUPIED', 'MAINTENANCE', 'EXPIRED', 'UNKNOWN'] })
  @IsOptional()
  @IsIn(['FREE', 'OCCUPIED', 'MAINTENANCE', 'EXPIRED', 'UNKNOWN'])
  declare status?: string;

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
