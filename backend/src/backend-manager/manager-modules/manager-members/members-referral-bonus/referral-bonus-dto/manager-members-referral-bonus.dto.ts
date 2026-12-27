// RESPONSIBILITY: Sanitized DTOs aligned with live PG admin_referrals & payout voucher schemas.
// FLOW: controllers -> ValidationPipe -> DTO classes -> service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

import { MANAGER_REFERRAL_BONUS_LIMITS } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-constants/manager-members-referral-bonus.constants.js';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

function sanitizeOptional(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const clean = value.replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replaceAll(/<[^>]*>/g, '').trim();
  return clean.length > 0 ? clean : undefined;
}

export class ManagerReferralBonusListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() branchId?: string;
  @ApiPropertyOptional({ enum: ['json', 'rag'] }) @IsOptional() @IsIn(['json', 'rag']) format?: 'json' | 'rag';
  @ApiPropertyOptional({ enum: ['Pending', 'Partial', 'Credited', 'Adjusted in Renewal'] })
  @IsOptional() @IsIn(['Pending', 'Partial', 'Credited', 'Adjusted in Renewal'])
  status?: string;
  @ApiPropertyOptional({ enum: ['FEE_ADJUSTMENT', 'CASH_UPI'] })
  @IsOptional() @IsIn(['FEE_ADJUSTMENT', 'CASH_UPI'])
  method?: string;
  @ApiPropertyOptional({ maxLength: MANAGER_REFERRAL_BONUS_LIMITS.NAME_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional() @IsString() @MaxLength(MANAGER_REFERRAL_BONUS_LIMITS.NAME_MAX)
  search?: string;
  @ApiPropertyOptional({ description: 'Filter referrals created on or after YYYY-MM-DD' })
  @IsOptional() @IsDateString()
  dateFrom?: string;
  @ApiPropertyOptional({ description: 'Filter referrals created on or before YYYY-MM-DD' })
  @IsOptional() @IsDateString()
  dateTo?: string;
}

export class CreateManagerReferralBonusDto {
  @ApiProperty({ format: 'uuid' }) @IsUUID() referrerMemberId!: string;

  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() referredMemberId?: string;

  @ApiProperty({ maxLength: MANAGER_REFERRAL_BONUS_LIMITS.NAME_MAX })
  @Transform(({ value }) => sanitizeOptional(value) ?? '')
  @IsString() @IsNotEmpty() @MaxLength(MANAGER_REFERRAL_BONUS_LIMITS.NAME_MAX)
  referredMemberName!: string;

  @ApiProperty({ minimum: 1, maximum: MANAGER_REFERRAL_BONUS_LIMITS.AMOUNT_MAX })
  @Type(() => Number) @IsInt() @Min(1) @Max(MANAGER_REFERRAL_BONUS_LIMITS.AMOUNT_MAX)
  bonusMinor!: number;

  @ApiPropertyOptional({ enum: ['FEE_ADJUSTMENT', 'CASH_UPI'] })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() || undefined : value))
  @IsOptional() @IsIn(['FEE_ADJUSTMENT', 'CASH_UPI'])
  plannedMethod?: 'FEE_ADJUSTMENT' | 'CASH_UPI';
}

export const ALLOWED_REFERRAL_PAYOUT_METHODS = ['FEE_ADJUSTMENT', 'CASH_UPI', 'UPI', 'CASH'] as const;

export class ApproveManagerReferralBonusDto {
  @ApiPropertyOptional({ minimum: 1, maximum: MANAGER_REFERRAL_BONUS_LIMITS.AMOUNT_MAX })
  @Type(() => Number) @IsOptional() @IsInt() @Min(1) @Max(MANAGER_REFERRAL_BONUS_LIMITS.AMOUNT_MAX)
  redeemAmountMinor?: number;

  @ApiPropertyOptional({ enum: ALLOWED_REFERRAL_PAYOUT_METHODS })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() || undefined : value))
  @IsOptional() @IsIn(ALLOWED_REFERRAL_PAYOUT_METHODS)
  method?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_REFERRAL_BONUS_LIMITS.NOTES_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_REFERRAL_BONUS_LIMITS.NOTES_MAX)
  notes?: string;
}

export class ReverseManagerReferralVoucherDto {
  @ApiPropertyOptional({ maxLength: MANAGER_REFERRAL_BONUS_LIMITS.NOTES_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_REFERRAL_BONUS_LIMITS.NOTES_MAX)
  reason?: string;
}
