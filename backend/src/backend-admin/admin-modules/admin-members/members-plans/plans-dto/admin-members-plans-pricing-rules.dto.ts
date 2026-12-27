// RESPONSIBILITY: Request DTOs for tenant pricing rules configuration (Rule 37, Rule 75, Rule 116).
// FLOW: command.controller | AdminMembersPlansService -> admin-members-plans-pricing-rules.dto.ts

import { Type } from 'class-transformer';
import { IsArray, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';

export class AdminMembersShiftPriceRuleDto {
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  declare id: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  declare name: string;

  @IsString()
  @MaxLength(32)
  declare startTime: string;

  @IsString()
  @MaxLength(32)
  declare endTime: string;

  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  declare monthlyPrice: number;

  @IsString()
  @MaxLength(60)
  declare hours: string;

  @IsString()
  @MaxLength(32)
  declare badge: string;
}

export class AdminMembersDurationTierRuleDto {
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  declare id: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  declare name: string;

  @IsInt()
  @Min(1)
  @Max(60)
  declare months: number;

  @IsNumber()
  @Min(0)
  @Max(90)
  declare discountPercent: number;
}

export class AdminMembersPricingRulesUpsertDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AdminMembersShiftPriceRuleDto)
  declare shifts: AdminMembersShiftPriceRuleDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AdminMembersDurationTierRuleDto)
  declare durationTiers: AdminMembersDurationTierRuleDto[];

  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  declare lockerMonthlyFee: number;

  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  declare reservedSeatMonthlyFee: number;

  @IsNumber()
  @Min(0)
  @Max(50)
  declare multiShiftDiscountPercent: number;

  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  declare defaultRegistrationFee: number;

  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  declare defaultSecurityDeposit: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  declare defaultReferralBonus?: number;
}
