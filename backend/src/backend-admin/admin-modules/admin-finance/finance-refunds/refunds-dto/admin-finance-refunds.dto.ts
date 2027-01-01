// RESPONSIBILITY: Request DTOs for finance refunds (Rule 37, Rule 116).
// FLOW: AdminFinanceRefundsCommandController | AdminFinanceRefundsQueryController | AdminFinanceRefundsService -> DTOs

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsInt, IsISO4217CurrencyCode, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import {
  ADMIN_FINANCE_REFUND_FORMATS,
  ADMIN_FINANCE_REFUND_STATUSES,
  ADMIN_FINANCE_REFUNDS_DEFAULT_CURRENCY,
  REFUND_ISO_DATE_RE,
} from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-constants/admin-finance-refunds.constants.js';

export class AdminFinanceRefundCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare branchId: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare memberId: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare paymentId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare securityDepositId?: string;

  @ApiPropertyOptional({ example: '2026-11-10', pattern: '^\\d{4}-\\d{2}-\\d{2}$' })
  @IsOptional()
  @IsString()
  @Matches(REFUND_ISO_DATE_RE)
  declare exitDate?: string;

  @ApiPropertyOptional({ default: 0, minimum: 0, maximum: Number.MAX_SAFE_INTEGER })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  declare depositHeldMinor?: number;

  @ApiPropertyOptional({ default: 0, minimum: 0, maximum: Number.MAX_SAFE_INTEGER })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  declare deductionAmountMinor?: number;

  @ApiProperty({ example: 200000, minimum: 1, maximum: Number.MAX_SAFE_INTEGER })
  @IsInt()
  @Min(1)
  @Max(Number.MAX_SAFE_INTEGER)
  declare refundAmountMinor: number;

  @ApiPropertyOptional({ default: ADMIN_FINANCE_REFUNDS_DEFAULT_CURRENCY })
  @IsOptional()
  @IsString()
  @IsISO4217CurrencyCode()
  declare currency?: string;

  @ApiProperty({ minLength: 3, maxLength: 255 })
  @IsString()
  @MinLength(3)
  @MaxLength(255)
  declare reason: string;

  @ApiPropertyOptional({ maxLength: 80, enum: ['CASH', 'UPI', 'CARD', 'BANK', 'BANK_TRANSFER', 'IMPS', 'NEFT', 'RTGS', 'UPI Transfer', 'UPI (GPay)', 'Direct Bank Transfer', 'Bank Transfer', 'Cash', 'Card'] })
  @IsOptional()
  @IsString()
  @IsIn(['CASH', 'UPI', 'CARD', 'BANK', 'BANK_TRANSFER', 'IMPS', 'NEFT', 'RTGS', 'UPI Transfer', 'UPI (GPay)', 'Direct Bank Transfer', 'Bank Transfer', 'Cash', 'Card'])
  @MaxLength(80)
  declare paymentMethod?: string;
}

export class AdminFinanceRefundStatusDto {
  @ApiProperty({ enum: ADMIN_FINANCE_REFUND_STATUSES })
  @IsIn(ADMIN_FINANCE_REFUND_STATUSES)
  declare status: (typeof ADMIN_FINANCE_REFUND_STATUSES)[number];

  @ApiPropertyOptional({ maxLength: 120, deprecated: true, description: 'Ignored; server uses verified JWT actorId.' })
  @IsOptional() @IsString() @MaxLength(120) declare processedBy?: string;

  @ApiPropertyOptional({ maxLength: 255 }) @IsOptional() @IsString() @MaxLength(255) declare rejectionReason?: string;
  @ApiPropertyOptional({ maxLength: 80, enum: ['CASH', 'UPI', 'CARD', 'BANK', 'BANK_TRANSFER', 'IMPS', 'NEFT', 'RTGS', 'UPI Transfer', 'UPI (GPay)', 'Direct Bank Transfer', 'Bank Transfer', 'Cash', 'Card'] })
  @IsOptional()
  @IsString()
  @IsIn(['CASH', 'UPI', 'CARD', 'BANK', 'BANK_TRANSFER', 'IMPS', 'NEFT', 'RTGS', 'UPI Transfer', 'UPI (GPay)', 'Direct Bank Transfer', 'Bank Transfer', 'Cash', 'Card'])
  @MaxLength(80)
  declare paymentMethod?: string;
  @ApiPropertyOptional({ maxLength: 120 }) @IsOptional() @IsString() @MaxLength(120) declare transactionUtr?: string;
  @ApiPropertyOptional({ maxLength: 120 }) @IsOptional() @IsString() @MaxLength(120) declare beneficiaryAccount?: string;
  @ApiPropertyOptional({ maxLength: 80 }) @IsOptional() @IsString() @MaxLength(80) declare receiptNumber?: string;
  @ApiPropertyOptional({ maxLength: 255 }) @IsOptional() @IsString() @MaxLength(255) declare notes?: string;
}

export class AdminFinanceRefundsListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ enum: ADMIN_FINANCE_REFUND_STATUSES })
  @IsOptional()
  @IsIn(ADMIN_FINANCE_REFUND_STATUSES)
  declare status?: string;

  @ApiPropertyOptional({ enum: ADMIN_FINANCE_REFUND_FORMATS })
  @IsOptional()
  @IsIn(ADMIN_FINANCE_REFUND_FORMATS)
  declare format?: (typeof ADMIN_FINANCE_REFUND_FORMATS)[number];

  @ApiPropertyOptional({ example: '' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ example: '2026-04-01', pattern: '^\\d{4}-\\d{2}-\\d{2}$' })
  @IsOptional()
  @IsString()
  @Matches(REFUND_ISO_DATE_RE)
  declare dateFrom?: string;

  @ApiPropertyOptional({ example: '2026-04-30', pattern: '^\\d{4}-\\d{2}-\\d{2}$' })
  @IsOptional()
  @IsString()
  @Matches(REFUND_ISO_DATE_RE)
  declare dateTo?: string;
}
