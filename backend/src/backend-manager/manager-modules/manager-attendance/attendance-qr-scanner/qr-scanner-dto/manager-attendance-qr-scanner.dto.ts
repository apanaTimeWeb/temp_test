// RESPONSIBILITY: Validated and sanitized DTOs for manager QR attendance scanner (Rules 3, 37, 46).
// FLOW: HTTP payload/query -> DTOs -> Controller -> Service

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

function sanitizeText(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  return value.replace(/<[^>]*>/g, '').replace(/[\u0000-\u001F\u007F]/g, '').trim();
}

export class ManagerQrScannerRecentQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Optional branch UUID (403 if outside JWT branch scope)' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class ScanManagerQrAttendanceDto {
  @ApiPropertyOptional({ description: 'Optional branch UUID (403 if outside JWT branch scope)' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ description: 'Member UUID' })
  @IsOptional()
  @IsUUID()
  memberId?: string;

  @ApiPropertyOptional({ maxLength: 255, description: 'Signed idc1 QR token, exact Smart ID / member code, or member UUID' })
  @Transform(({ value }) => sanitizeText(value))
  @IsOptional()
  @IsString()
  @MaxLength(255)
  smartId?: string;

  @ApiPropertyOptional({ enum: ['AUTO', 'CHECK_IN', 'CHECK_OUT'] })
  @IsOptional()
  @IsIn(['AUTO', 'CHECK_IN', 'CHECK_OUT'])
  action?: 'AUTO' | 'CHECK_IN' | 'CHECK_OUT';

  @ApiPropertyOptional({ description: 'Override early shift check-in warning (audited)' })
  @IsOptional()
  @IsBoolean()
  overrideEarly?: boolean;

  @ApiPropertyOptional({ maxLength: 12, description: 'Optional kiosk override PIN (verified against server QR_OVERRIDE_PIN when configured)' })
  @Transform(({ value }) => sanitizeText(value))
  @IsOptional()
  @IsString()
  @MaxLength(12)
  overridePin?: string;
}
