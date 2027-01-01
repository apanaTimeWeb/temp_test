// RESPONSIBILITY: Request DTOs for member directory CRUD and waivers (Rule 37, Rule 116).
// FLOW: controllers | services -> admin-members-directory.dto.ts

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsBoolean, IsEmail, IsIn, IsInt, IsISO4217CurrencyCode, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

import {
  ADMIN_MEMBERS_DIRECTORY_DEFAULT_CURRENCY,
  MEMBER_FEE_STATUSES,
  MEMBER_ISO_DATE_RE,
  MEMBER_STATUSES,
  MEMBER_WAIVER_CATEGORIES,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-constants/admin-members-directory.constants.js';

export class AdminMembersDirectoryCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare branchId: string;

  @ApiProperty({ example: 'Aarav Sharma', minLength: 2, maxLength: 120 })
  @IsString() @MinLength(2) @MaxLength(120)
  declare name: string;

  @ApiProperty({ example: 'aarav@example.com' })
  @IsEmail() @MaxLength(254)
  declare email: string;

  @ApiProperty({ example: '9876543210' })
  @IsString() @MinLength(7) @MaxLength(32)
  declare phone: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @IsUUID()
  declare planId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @IsUUID()
  declare shiftId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @IsUUID()
  declare seatId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @IsUUID()
  declare lockerId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @IsUUID()
  declare enquiryId?: string;

  @ApiPropertyOptional({ maxLength: 64 })
  @IsOptional() @IsString() @MaxLength(64)
  declare category?: string;

  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional() @IsString() @MaxLength(80)
  declare department?: string;

  @ApiProperty({ example: '2026-11-01', pattern: '^\\d{4}-\\d{2}-\\d{2}$' })
  @IsString() @Matches(MEMBER_ISO_DATE_RE)
  declare joinDate: string;

  @ApiProperty({ example: '2026-12-01', pattern: '^\\d{4}-\\d{2}-\\d{2}$' })
  @IsString() @Matches(MEMBER_ISO_DATE_RE)
  declare expiryDate: string;

  @ApiPropertyOptional({ default: 0, minimum: 0, maximum: Number.MAX_SAFE_INTEGER })
  @IsOptional() @IsInt() @Min(0) @Max(Number.MAX_SAFE_INTEGER)
  declare totalPaidMinor?: number;

  @ApiPropertyOptional({ default: 0, minimum: 0, maximum: Number.MAX_SAFE_INTEGER })
  @IsOptional() @IsInt() @Min(0) @Max(Number.MAX_SAFE_INTEGER)
  declare dueFeeMinor?: number;

  @ApiPropertyOptional({ default: ADMIN_MEMBERS_DIRECTORY_DEFAULT_CURRENCY })
  @IsOptional() @IsString() @Matches(/^[A-Z]{3}$/)
  @IsISO4217CurrencyCode({ message: 'currency must be a valid ISO-4217 currency code' })
  declare currency?: string;
}

export class AdminMembersDirectoryUpdateDto {
  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional() @IsString() @MinLength(2) @MaxLength(120)
  declare name?: string;

  @ApiPropertyOptional({ maxLength: 32 })
  @IsOptional() @IsString() @MinLength(7) @MaxLength(32)
  declare phone?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @IsUUID()
  declare planId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @IsUUID()
  declare shiftId?: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional() @IsUUID()
  declare seatId?: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional() @IsUUID()
  declare lockerId?: string | null;

  @ApiPropertyOptional({ enum: MEMBER_STATUSES })
  @IsOptional() @IsIn(MEMBER_STATUSES)
  declare status?: (typeof MEMBER_STATUSES)[number];

  @ApiPropertyOptional({ enum: MEMBER_FEE_STATUSES })
  @IsOptional() @IsIn(MEMBER_FEE_STATUSES)
  declare feeStatus?: (typeof MEMBER_FEE_STATUSES)[number];

  @ApiPropertyOptional({ example: '2026-12-31', pattern: '^\\d{4}-\\d{2}-\\d{2}$' })
  @IsOptional() @IsString() @Matches(MEMBER_ISO_DATE_RE)
  declare expiryDate?: string;

  @ApiPropertyOptional({ maxLength: 64 })
  @IsOptional() @IsString() @MaxLength(64)
  declare category?: string;

  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional() @IsString() @MaxLength(80)
  declare department?: string;

  @ApiPropertyOptional({ description: 'Must be true when upgrading to a higher-priced membership plan directly.' })
  @IsOptional() @IsBoolean()
  declare acknowledgeFeeDelta?: boolean;
}

export class AdminMembersDirectoryGrantWaiverDto {
  @ApiProperty({ enum: MEMBER_WAIVER_CATEGORIES })
  @IsIn(MEMBER_WAIVER_CATEGORIES)
  declare category: (typeof MEMBER_WAIVER_CATEGORIES)[number];

  @ApiProperty({ example: 100000, minimum: 1, maximum: Number.MAX_SAFE_INTEGER })
  @IsInt() @Min(1) @Max(Number.MAX_SAFE_INTEGER)
  declare amountMinor: number;

  @ApiProperty({ example: 'Fee concession approved by Admin.', maxLength: 1000 })
  @IsString() @MinLength(2) @MaxLength(1000)
  declare reason: string;
}
