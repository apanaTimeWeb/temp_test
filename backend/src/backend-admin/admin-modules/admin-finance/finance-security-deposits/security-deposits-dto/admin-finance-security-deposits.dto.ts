// RESPONSIBILITY: Request DTOs for security deposits (Rule 37, Rule 116).
// FLOW: controllers | services -> admin-finance-security-deposits.dto.ts

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsISO4217CurrencyCode, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches,
  Max, MaxLength, Min, Validate, ValidatorConstraint, type ValidatorConstraintInterface,
} from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';
import {
  ADMIN_FINANCE_DEPOSIT_COLLECT_MODES, ADMIN_FINANCE_DEPOSIT_FORMATS, ADMIN_FINANCE_DEPOSIT_REFUND_MODES, ADMIN_FINANCE_DEPOSIT_STATUSES,
  ADMIN_FINANCE_SECURITY_DEPOSITS_DEFAULT_CURRENCY, DEPOSIT_ISO_CURRENCY_RE, DEPOSIT_ISO_DATE_RE,
} from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-constants/admin-finance-security-deposits.constants.js';
import { isValidDepositCalendarDate } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-mappers/admin-finance-security-deposits.mapper.js';

const trimStr = ({ value }: { value: unknown }): unknown => (typeof value === 'string' ? value.trim() : value);

@ValidatorConstraint({ name: 'isDepositCalendarDate', async: false })
class IsDepositCalendarDateConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean { return typeof value === 'string' && isValidDepositCalendarDate(value); }
  defaultMessage(): string { return '$property must be a valid YYYY-MM-DD calendar date'; }
}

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

  @ApiPropertyOptional({ default: ADMIN_FINANCE_SECURITY_DEPOSITS_DEFAULT_CURRENCY, pattern: '^[A-Z]{3}$' })
  @IsOptional() @Transform(trimStr) @IsString() @Matches(DEPOSIT_ISO_CURRENCY_RE) @IsISO4217CurrencyCode()
  declare currency?: string;

  @ApiPropertyOptional({ maxLength: 120, deprecated: true, description: 'Ignored; server uses verified JWT actorId.' })
  @IsOptional() @IsString() @MaxLength(120)
  declare collectedBy?: string;

  @ApiProperty({ example: '2026-11-01', pattern: '^\\d{4}-\\d{2}-\\d{2}$' })
  @Transform(trimStr) @IsString() @Matches(DEPOSIT_ISO_DATE_RE) @Validate(IsDepositCalendarDateConstraint)
  declare collectedDate: string;

  @ApiPropertyOptional({ example: 'A-12', maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  declare seatCode?: string;

  @ApiPropertyOptional({ maxLength: 255, description: 'Required to collect an additional active deposit when one is already HELD.' })
  @IsOptional() @IsString() @MaxLength(255)
  declare overrideReason?: string;

  @ApiPropertyOptional({ enum: ADMIN_FINANCE_DEPOSIT_COLLECT_MODES, default: 'CASH', description: 'Payment collection mode persisted for cashbook/ledger parity.' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim().toUpperCase().replace(/-/g, '_') : value))
  @IsIn(ADMIN_FINANCE_DEPOSIT_COLLECT_MODES)
  declare mode?: (typeof ADMIN_FINANCE_DEPOSIT_COLLECT_MODES)[number];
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

  @ApiPropertyOptional({ minimum: 1, maximum: Number.MAX_SAFE_INTEGER, description: 'Atomic incremental deduction delta added inside row lock.' })
  @IsOptional() @IsInt() @Min(1) @Max(Number.MAX_SAFE_INTEGER)
  declare deductionDeltaMinor?: number;

  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  declare deductionReason?: string;

  @ApiPropertyOptional({ example: '2026-11-15', pattern: '^\\d{4}-\\d{2}-\\d{2}$' })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @Matches(DEPOSIT_ISO_DATE_RE)
  @Validate(IsDepositCalendarDateConstraint)
  declare refundedDate?: string;

  @ApiPropertyOptional({ enum: ADMIN_FINANCE_DEPOSIT_REFUND_MODES })
  @IsOptional()
  @IsIn(ADMIN_FINANCE_DEPOSIT_REFUND_MODES)
  declare refundMode?: (typeof ADMIN_FINANCE_DEPOSIT_REFUND_MODES)[number];

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare transactionRef?: string;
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
  @Transform(trimStr) @IsString() @Matches(DEPOSIT_ISO_DATE_RE) @Validate(IsDepositCalendarDateConstraint)
  declare dateFrom?: string;

  @ApiPropertyOptional({ example: '2026-04-30', pattern: '^\\d{4}-\\d{2}-\\d{2}$' })
  @IsOptional()
  @Transform(trimStr) @IsString() @Matches(DEPOSIT_ISO_DATE_RE) @Validate(IsDepositCalendarDateConstraint)
  declare dateTo?: string;
}

export class AdminFinanceSecurityDepositsMembersQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional() @Transform(trimStr) @IsString() @MaxLength(100)
  declare search?: string;

  @ApiPropertyOptional({ default: 25, minimum: 1, maximum: 50 })
  @IsOptional() @Transform(({ value }: { value: unknown }) => (value === undefined || value === '' ? undefined : Number(value)))
  @IsInt() @Min(1) @Max(50)
  declare limit?: number;
}
