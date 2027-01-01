// RESPONSIBILITY: DTOs for member discount coupons (Rule 37, Rule 116).
// FLOW: controllers | services -> admin-members-coupons.dto.ts

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsInt, IsISO4217CurrencyCode, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import {
  ADMIN_MEMBERS_COUPONS_DEFAULT_CURRENCY,
  COUPON_DISCOUNT_TYPES_DTO,
  COUPON_FORMATS,
  COUPON_INT4_MAX,
  COUPON_ISO_DATE_RE,
  COUPON_STATUSES,
} from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-constants/admin-members-coupons.constants.js';

export class AdminMembersCouponCreateDto {
  @ApiProperty({ example: 'WELCOME10', minLength: 2, maxLength: 40 })
  @IsString() @MinLength(2) @MaxLength(40)
  declare code: string;

  @ApiProperty({ enum: COUPON_DISCOUNT_TYPES_DTO })
  @IsIn(COUPON_DISCOUNT_TYPES_DTO)
  declare discountType: (typeof COUPON_DISCOUNT_TYPES_DTO)[number];

  @ApiProperty({ example: 10, minimum: 1, maximum: COUPON_INT4_MAX })
  @IsInt() @Min(1) @Max(COUPON_INT4_MAX)
  declare discountValue: number;

  @ApiPropertyOptional({ default: ADMIN_MEMBERS_COUPONS_DEFAULT_CURRENCY })
  @IsOptional() @IsString() @Matches(/^[A-Z]{3}$/)
  @IsISO4217CurrencyCode({ message: 'currency must be a valid ISO-4217 currency code' })
  declare currency?: string;

  @ApiPropertyOptional({ default: 100, minimum: 1, maximum: COUPON_INT4_MAX })
  @IsOptional() @IsInt() @Min(1) @Max(COUPON_INT4_MAX)
  declare maxUses?: number;

  @ApiPropertyOptional({ example: '2026-01-01', pattern: '^\\d{4}-\\d{2}-\\d{2}$' })
  @IsOptional() @IsString() @Matches(COUPON_ISO_DATE_RE)
  declare validFrom?: string;

  @ApiPropertyOptional({ example: '2027-12-31', pattern: '^\\d{4}-\\d{2}-\\d{2}$' })
  @IsOptional() @IsString() @Matches(COUPON_ISO_DATE_RE)
  declare validUntil?: string;

  @ApiPropertyOptional({ example: '2027-12-31', pattern: '^\\d{4}-\\d{2}-\\d{2}$' })
  @IsOptional() @IsString() @Matches(COUPON_ISO_DATE_RE)
  declare expiryDate?: string;

  @ApiPropertyOptional({ default: 'All Branches', maxLength: 120 })
  @IsOptional() @IsString() @MaxLength(120)
  declare branchApplicability?: string;
}

export class AdminMembersCouponUpdateDto {
  @ApiPropertyOptional({ enum: COUPON_STATUSES })
  @IsOptional() @IsIn(COUPON_STATUSES)
  declare status?: (typeof COUPON_STATUSES)[number];

  @ApiPropertyOptional({ minimum: 1, maximum: COUPON_INT4_MAX })
  @IsOptional() @IsInt() @Min(1) @Max(COUPON_INT4_MAX)
  declare maxUses?: number;

  @ApiPropertyOptional({ example: '2026-01-01', pattern: '^\\d{4}-\\d{2}-\\d{2}$' })
  @IsOptional() @IsString() @Matches(COUPON_ISO_DATE_RE)
  declare validFrom?: string;

  @ApiPropertyOptional({ example: '2027-12-31', pattern: '^\\d{4}-\\d{2}-\\d{2}$' })
  @IsOptional() @IsString() @Matches(COUPON_ISO_DATE_RE)
  declare validUntil?: string;
}

export class AdminMembersCouponsListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: COUPON_STATUSES })
  @IsOptional() @IsIn(COUPON_STATUSES)
  declare status?: (typeof COUPON_STATUSES)[number];

  @ApiPropertyOptional({ enum: COUPON_FORMATS })
  @IsOptional() @IsIn(COUPON_FORMATS)
  declare format?: (typeof COUPON_FORMATS)[number];

  @ApiPropertyOptional({ example: '' })
  @IsOptional() @IsString() @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional() @IsString() @MaxLength(120)
  declare branchApplicability?: string;
}
