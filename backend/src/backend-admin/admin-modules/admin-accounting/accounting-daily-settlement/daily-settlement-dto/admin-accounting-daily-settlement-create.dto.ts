// RESPONSIBILITY: Validated create payload DTO for daily cash settlements (Rule 3, Rule 37, Rule 116).
// FLOW: AdminAccountingDailySettlementCommandController -> AdminAccountingDailySettlementCreateDto -> Service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsInt, IsISO4217CurrencyCode, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export class AdminAccountingDailySettlementCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare branchId: string;

  @ApiProperty({ example: '2026-11-01', description: 'Business settlement date (YYYY-MM-DD, Rule 71).' })
  @IsString()
  @Matches(ISO_DATE_RE, { message: 'settlementDate must be formatted as YYYY-MM-DD.' })
  declare settlementDate: string;

  @ApiProperty({ example: 'Morning Shift', maxLength: 80 })
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  declare shiftName: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare managerId: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare managerName?: string;

  @ApiProperty({ minimum: 0, maximum: Number.MAX_SAFE_INTEGER })
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  declare openingCashMinor: number;

  @ApiProperty({ minimum: 0, maximum: Number.MAX_SAFE_INTEGER })
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  declare cashCollectedMinor: number;

  @ApiProperty({ minimum: 0, maximum: Number.MAX_SAFE_INTEGER })
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  declare upiCollectedMinor: number;

  @ApiProperty({ minimum: 0, maximum: Number.MAX_SAFE_INTEGER })
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  declare expensesPaidMinor: number;

  @ApiProperty({ minimum: 0, maximum: Number.MAX_SAFE_INTEGER })
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  declare actualHandoverCashMinor: number;

  @ApiPropertyOptional({ minimum: 0, maximum: Number.MAX_SAFE_INTEGER, description: 'Opening float retained in drawer for next shift (minor units).' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  declare retainedFloatMinor?: number;

  @ApiPropertyOptional({ default: 'INR' })
  @IsOptional()
  @IsString()
  @IsISO4217CurrencyCode()
  declare currency?: string;

  @ApiPropertyOptional({ maxLength: 1000, description: 'Safe http/https bank deposit slip URL or single-slash relative upload path.' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Matches(/^(https?:\/\/[^\s"'<>]+|\/(?!\/)[^\s"'<>\\]*)$/i, { message: 'bankDepositSlipUrl must be an http(s) URL or safe relative path.' })
  @MaxLength(1000)
  declare bankDepositSlipUrl?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare bankReferenceNumber?: string;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  declare managerNotes?: string;
}
