// RESPONSIBILITY: Request DTOs for security deposits (Rule 37, Rule 116).
// FLOW: controllers | services -> admin-finance-security-deposits.dto.ts

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import {
  ADMIN_FINANCE_DEPOSIT_FORMATS,
  ADMIN_FINANCE_DEPOSIT_STATUSES,
  ADMIN_FINANCE_SECURITY_DEPOSITS_DEFAULT_CURRENCY,
  DEPOSIT_ISO_DATE_RE,
} from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-constants/admin-finance-security-deposits.constants.js';

export class AdminFinanceSecurityDepositCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare branchId: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare memberId: string;

  @ApiProperty({ example: 150000, minimum: 1, maximum: Number.MAX_SAFE_INTEGER })
  @IsInt()
  @Min(1)
  @Max(Number.MAX_SAFE_INTEGER)
  declare depositAmountMinor: number;

  @ApiPropertyOptional({ default: ADMIN_FINANCE_SECURITY_DEPOSITS_DEFAULT_CURRENCY })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z]{3}$/)
  declare currency?: string;

  @ApiPropertyOptional({ maxLength: 120, deprecated: true, description: 'Ignored; server uses verified JWT actorId.' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare collectedBy?: string;

  @ApiProperty({ example: '2026-11-01', pattern: '^\\d{4}-\\d{2}-\\d{2}$' })
  @IsString()
  @Matches(DEPOSIT_ISO_DATE_RE)
  declare collectedDate: string;

  @ApiPropertyOptional({ example: 'A-12', maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  declare seatCode?: string;
}

export class AdminFinanceSecurityDepositSettleDto {
  @ApiPropertyOptional({ enum: ADMIN_FINANCE_DEPOSIT_STATUSES })
  @IsOptional()
  @IsIn(ADMIN_FINANCE_DEPOSIT_STATUSES)
  declare status?: (typeof ADMIN_FINANCE_DEPOSIT_STATUSES)[number];

  @ApiPropertyOptional({ enum: ADMIN_FINANCE_DEPOSIT_STATUSES })
  @IsOptional()
  @IsIn(ADMIN_FINANCE_DEPOSIT_STATUSES)
  declare action?: (typeof ADMIN_FINANCE_DEPOSIT_STATUSES)[number];

  @ApiPropertyOptional({ default: 0, minimum: 0, maximum: Number.MAX_SAFE_INTEGER })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  declare deductionAmountMinor?: number;

  @ApiPropertyOptional({ default: 0, minimum: 0, maximum: Number.MAX_SAFE_INTEGER })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  declare deductedAmountMinor?: number;

  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  declare deductionReason?: string;

  @ApiPropertyOptional({ example: '2026-11-15', pattern: '^\\d{4}-\\d{2}-\\d{2}$' })
  @IsOptional()
  @IsString()
  @Matches(DEPOSIT_ISO_DATE_RE)
  declare refundedDate?: string;
}

export class AdminFinanceSecurityDepositsListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ enum: ADMIN_FINANCE_DEPOSIT_STATUSES })
  @IsOptional()
  @IsIn(ADMIN_FINANCE_DEPOSIT_STATUSES)
  declare status?: string;

  @ApiPropertyOptional({ enum: ADMIN_FINANCE_DEPOSIT_FORMATS })
  @IsOptional()
  @IsIn(ADMIN_FINANCE_DEPOSIT_FORMATS)
  declare format?: (typeof ADMIN_FINANCE_DEPOSIT_FORMATS)[number];

  @ApiPropertyOptional({ example: '' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ example: '2026-04-01', pattern: '^\\d{4}-\\d{2}-\\d{2}$' })
  @IsOptional()
  @IsString()
  @Matches(DEPOSIT_ISO_DATE_RE)
  declare dateFrom?: string;

  @ApiPropertyOptional({ example: '2026-04-30', pattern: '^\\d{4}-\\d{2}-\\d{2}$' })
  @IsOptional()
  @IsString()
  @Matches(DEPOSIT_ISO_DATE_RE)
  declare dateTo?: string;
}
