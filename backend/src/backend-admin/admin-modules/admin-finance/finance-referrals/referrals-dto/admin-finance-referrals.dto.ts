// RESPONSIBILITY: Validated request/query DTOs with Swagger metadata for referrals and payout vouchers (Rule 37, 109, 116).
// FLOW: controllers | service -> admin-finance-referrals.dto.ts

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { ArrayMaxSize, IsArray, IsIn, IsInt, IsISO4217CurrencyCode, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import {
  ADMIN_FINANCE_REFERRALS_DEFAULT_CURRENCY,
  ADMIN_FINANCE_REFERRAL_VOUCHER_MODE_VALUES,
  ADMIN_FINANCE_REFERRALS_FORMAT_VALUES,
  ADMIN_FINANCE_REFERRALS_ISO_DATE_REGEX,
} from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-constants/admin-finance-referrals.constants.js';

export class AdminFinanceReferralCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare branchId: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare referrerMemberId: string;

  @ApiPropertyOptional({ type: [String], default: [] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  @MaxLength(120, { each: true })
  declare referredMemberNames?: string[];

  @ApiProperty({ example: 10000 })
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  declare bonusEarnedMinor: number;

  @ApiPropertyOptional({ default: ADMIN_FINANCE_REFERRALS_DEFAULT_CURRENCY })
  @IsOptional()
  @IsString()
  @IsISO4217CurrencyCode()
  declare currency?: string;
}

export class AdminFinanceReferralVoucherCreateDto {
  @ApiProperty({ example: 10000 })
  @IsInt()
  @Min(1)
  @Max(Number.MAX_SAFE_INTEGER)
  declare amountMinor: number;

  @ApiPropertyOptional({ enum: ADMIN_FINANCE_REFERRAL_VOUCHER_MODE_VALUES, default: 'FEE_ADJUSTMENT' })
  @IsOptional()
  @IsIn(ADMIN_FINANCE_REFERRAL_VOUCHER_MODE_VALUES)
  declare mode?: (typeof ADMIN_FINANCE_REFERRAL_VOUCHER_MODE_VALUES)[number];

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare utrReference?: string;

  @ApiPropertyOptional({ deprecated: true, maxLength: 120, description: 'Deprecated and ignored; verified JWT actorId is always recorded as authorizedBy' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare authorizedBy?: string;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  declare notes?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare studentUpi?: string;

  @ApiPropertyOptional({ maxLength: 40 })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  declare subChannel?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare invoiceCreditNote?: string;
}

export class AdminFinanceReferralsListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ enum: ADMIN_FINANCE_REFERRALS_FORMAT_VALUES })
  @IsOptional()
  @IsIn(ADMIN_FINANCE_REFERRALS_FORMAT_VALUES)
  declare format?: (typeof ADMIN_FINANCE_REFERRALS_FORMAT_VALUES)[number];

  @ApiPropertyOptional({ example: '2026-04-01' })
  @IsOptional()
  @Matches(ADMIN_FINANCE_REFERRALS_ISO_DATE_REGEX, { message: 'dateFrom must be YYYY-MM-DD' })
  declare dateFrom?: string;

  @ApiPropertyOptional({ example: '2026-04-30' })
  @IsOptional()
  @Matches(ADMIN_FINANCE_REFERRALS_ISO_DATE_REGEX, { message: 'dateTo must be YYYY-MM-DD' })
  declare dateTo?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare search?: string;
}

export class AdminFinanceReferralVouchersQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ enum: ADMIN_FINANCE_REFERRALS_FORMAT_VALUES })
  @IsOptional()
  @IsIn(ADMIN_FINANCE_REFERRALS_FORMAT_VALUES)
  declare format?: (typeof ADMIN_FINANCE_REFERRALS_FORMAT_VALUES)[number];
}
