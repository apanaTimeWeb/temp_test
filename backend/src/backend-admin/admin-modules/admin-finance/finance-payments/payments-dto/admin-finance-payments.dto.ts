// RESPONSIBILITY: Validated request/query DTOs with Swagger metadata for finance payments (Rule 37, 109, 116).
// FLOW: controllers | service -> admin-finance-payments.dto.ts

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsInt, IsISO4217CurrencyCode, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import {
  ADMIN_FINANCE_PAYMENTS_DEFAULT_CURRENCY,
  ADMIN_FINANCE_PAYMENT_MODE_VALUES,
  ADMIN_FINANCE_PAYMENT_STATUS_VALUES,
  ADMIN_FINANCE_PAYMENTS_FORMAT_VALUES,
  ADMIN_FINANCE_PAYMENTS_ISO_DATE_REGEX,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-constants/admin-finance-payments.constants.js';

export class AdminFinancePaymentCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare branchId: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare memberId: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare couponId?: string;

  @ApiProperty({ example: '2026-11-01' })
  @Matches(ADMIN_FINANCE_PAYMENTS_ISO_DATE_REGEX, { message: 'paymentDate must be YYYY-MM-DD' })
  declare paymentDate: string;

  @ApiProperty({ example: 150000, description: 'Amount in minor units (paise)' })
  @IsInt()
  @Min(1)
  @Max(Number.MAX_SAFE_INTEGER)
  declare amountMinor: number;

  @ApiPropertyOptional({ default: 0, minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  declare lateFeeMinor?: number;

  @ApiPropertyOptional({ default: ADMIN_FINANCE_PAYMENTS_DEFAULT_CURRENCY })
  @IsOptional()
  @IsString()
  @IsISO4217CurrencyCode()
  declare currency?: string;

  @ApiProperty({ enum: ADMIN_FINANCE_PAYMENT_MODE_VALUES })
  @IsIn(ADMIN_FINANCE_PAYMENT_MODE_VALUES)
  declare mode: (typeof ADMIN_FINANCE_PAYMENT_MODE_VALUES)[number];

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare txnId?: string;

  @ApiPropertyOptional({ maxLength: 120, description: 'Deprecated client hint; verified JWT actorId is authoritative' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare receivedBy?: string;

  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  declare remark?: string;
}

export class AdminFinancePaymentsListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ enum: ADMIN_FINANCE_PAYMENT_STATUS_VALUES })
  @IsOptional()
  @IsIn(ADMIN_FINANCE_PAYMENT_STATUS_VALUES)
  declare status?: string;

  @ApiPropertyOptional({ enum: ADMIN_FINANCE_PAYMENT_MODE_VALUES })
  @IsOptional()
  @IsIn(ADMIN_FINANCE_PAYMENT_MODE_VALUES)
  declare mode?: string;

  @ApiPropertyOptional({ enum: ADMIN_FINANCE_PAYMENTS_FORMAT_VALUES })
  @IsOptional()
  @IsIn(ADMIN_FINANCE_PAYMENTS_FORMAT_VALUES)
  declare format?: (typeof ADMIN_FINANCE_PAYMENTS_FORMAT_VALUES)[number];

  @ApiPropertyOptional({ example: '', maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;
}
