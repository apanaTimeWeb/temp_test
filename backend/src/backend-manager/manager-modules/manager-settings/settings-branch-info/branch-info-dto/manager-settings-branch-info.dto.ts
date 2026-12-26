// RESPONSIBILITY: Validated and sanitized DTOs aligned with live PG widths and explicit clear semantics for manager branch info.
// FLOW: HTTP controllers -> ValidationPipe -> manager-settings-branch-info.dto.ts -> service

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsEmail, IsIn, IsOptional, IsString, IsUUID, MaxLength, ValidateIf } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

export const ALLOWED_WIFI_SECURITIES = ['WPA', 'WPA2', 'WPA3', 'WEP', 'nopass'] as const;

function cleanText(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  return value.replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replaceAll(/<[^>]*>/g, '').trim();
}

function cleanSecretControlChars(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  return value.replaceAll(/[\u0000-\u001F\u007F]/g, '').trim();
}

export class ManagerBranchInfoQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class UpdateManagerBranchInfoDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @Transform(({ value }) => cleanText(value))
  @IsOptional()
  @IsString()
  @MaxLength(120)
  timingLabel?: string;

  @ApiPropertyOptional({ maxLength: 32 })
  @Transform(({ value }) => cleanText(value))
  @IsOptional()
  @IsString()
  @MaxLength(32)
  supportPhone?: string;

  @ApiPropertyOptional({ maxLength: 254 })
  @Transform(({ value }) => cleanText(value))
  @IsOptional()
  @ValidateIf((_, value) => value !== '' && value !== null && value !== undefined)
  @IsEmail()
  @MaxLength(254)
  supportEmail?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @Transform(({ value }) => cleanText(value))
  @IsOptional()
  @IsString()
  @MaxLength(120)
  wifiSsid?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @Transform(({ value }) => cleanSecretControlChars(value))
  @IsOptional()
  @IsString()
  @MaxLength(120)
  wifiPassword?: string;

  @ApiPropertyOptional({ enum: ALLOWED_WIFI_SECURITIES })
  @Transform(({ value }) => cleanText(value))
  @IsOptional()
  @IsString()
  @IsIn(ALLOWED_WIFI_SECURITIES)
  @MaxLength(32)
  wifiSecurity?: string;

  @ApiPropertyOptional({ maxLength: 80 })
  @Transform(({ value }) => cleanText(value))
  @IsOptional()
  @IsString()
  @MaxLength(80)
  wifiFrequency?: string;

  @ApiPropertyOptional({ maxLength: 500 })
  @Transform(({ value }) => cleanText(value))
  @IsOptional()
  @IsString()
  @MaxLength(500)
  wifiInstructions?: string;
}
