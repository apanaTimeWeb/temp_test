// RESPONSIBILITY: DTOs for lockers matrix CRUD, allotment, and policy (Rule 37, Rule 116).
// FLOW: controllers | services -> admin-lockers-matrix.dto.ts

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsInt, IsISO4217CurrencyCode, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';
import { ADMIN_LOCKER_FORMATS, ADMIN_LOCKER_STATUSES, ADMIN_LOCKERS_MATRIX_DEFAULT_CURRENCY, LOCKER_ISO_DATE_RE } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-constants/admin-lockers-matrix.constants.js';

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
  @ApiPropertyOptional({ enum: ADMIN_LOCKER_STATUSES })
  @IsOptional()
  @IsIn(ADMIN_LOCKER_STATUSES)
  declare status?: (typeof ADMIN_LOCKER_STATUSES)[number];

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

  @ApiPropertyOptional({ example: '2026-11-01', pattern: '^\\d{4}-\\d{2}-\\d{2}$' })
  @IsOptional()
  @IsString()
  @Matches(LOCKER_ISO_DATE_RE)
  declare allottedDate?: string;

  @ApiPropertyOptional({ example: '2026-12-01', pattern: '^\\d{4}-\\d{2}-\\d{2}$' })
  @IsOptional()
  @IsString()
  @Matches(LOCKER_ISO_DATE_RE)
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

  @ApiPropertyOptional({ minimum: 0, maximum: Number.MAX_SAFE_INTEGER })
  @IsOptional() @IsInt() @Min(0) @Max(Number.MAX_SAFE_INTEGER)
  declare lostKeyFineMinor?: number;
}

export class AdminLockersUpsertPolicyDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @IsUUID()
  declare branchId?: string;

  @ApiProperty({ example: 20000, minimum: 0, maximum: Number.MAX_SAFE_INTEGER })
  @IsInt() @Min(0) @Max(Number.MAX_SAFE_INTEGER)
  declare monthlyRentMinor: number;

  @ApiProperty({ example: 50000, minimum: 0, maximum: Number.MAX_SAFE_INTEGER })
  @IsInt() @Min(0) @Max(Number.MAX_SAFE_INTEGER)
  declare securityDepositMinor: number;

  @ApiProperty({ example: 15000, minimum: 0, maximum: Number.MAX_SAFE_INTEGER })
  @IsInt() @Min(0) @Max(Number.MAX_SAFE_INTEGER)
  declare lostKeyFeeMinor: number;

  @ApiProperty({ example: 2000, minimum: 0, maximum: Number.MAX_SAFE_INTEGER })
  @IsInt() @Min(0) @Max(Number.MAX_SAFE_INTEGER)
  declare lateFeePerDayMinor: number;

  @ApiPropertyOptional({ default: ADMIN_LOCKERS_MATRIX_DEFAULT_CURRENCY })
  @IsOptional() @IsString() @Matches(/^[A-Z]{3}$/)
  @IsISO4217CurrencyCode({ message: 'currency must be a valid ISO-4217 currency code' })
  declare currency?: string;
}

export class AdminLockersPolicyQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ enum: ADMIN_LOCKER_FORMATS })
  @IsOptional() @IsIn(ADMIN_LOCKER_FORMATS)
  declare format?: (typeof ADMIN_LOCKER_FORMATS)[number];
}

export class AdminLockersMatrixListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ enum: ADMIN_LOCKER_STATUSES })
  @IsOptional() @IsIn(ADMIN_LOCKER_STATUSES)
  declare status?: string;

  @ApiPropertyOptional({ enum: ADMIN_LOCKER_FORMATS })
  @IsOptional() @IsIn(ADMIN_LOCKER_FORMATS)
  declare format?: (typeof ADMIN_LOCKER_FORMATS)[number];

  @ApiPropertyOptional({ example: '' })
  @IsOptional() @IsString() @MaxLength(120)
  search?: string;
}

export class AdminLockersMemberPreviewQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @IsUUID()
  declare branchId?: string;

  @ApiProperty({ example: 'Aarav', minLength: 1, maxLength: 80 })
  @IsString() @MinLength(1) @MaxLength(80)
  declare q: string;
}
