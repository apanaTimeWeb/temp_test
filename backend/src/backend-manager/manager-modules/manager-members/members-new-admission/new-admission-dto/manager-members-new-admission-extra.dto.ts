// RESPONSIBILITY: Sanitized query DTOs for new admission options and coupon validation.
// FLOW: QueryController -> ValidationPipe -> service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength } from 'class-validator';

import { MANAGER_NEW_ADMISSION_LIMITS } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-constants/manager-members-new-admission.constants.js';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

function sanitizeText(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const clean = value.replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replaceAll(/<[^>]*>/g, '').trim();
  return clean.length > 0 ? clean : undefined;
}

export class ManagerNewAdmissionOptionsQueryDto extends PaginationQueryDto {
  @ApiProperty({ format: 'uuid' }) @IsUUID() branchId!: string;
  @ApiPropertyOptional({ enum: ['json', 'rag'] }) @IsOptional() @IsIn(['json', 'rag']) format?: 'json' | 'rag';
}

export class ManagerNewAdmissionValidateCouponQueryDto {
  @ApiProperty({ example: 'DIS-100', minLength: 1, maxLength: MANAGER_NEW_ADMISSION_LIMITS.COUPON_CODE_MAX })
  @Transform(({ value }) => sanitizeText(value) ?? '')
  @IsString() @MinLength(1) @MaxLength(MANAGER_NEW_ADMISSION_LIMITS.COUPON_CODE_MAX)
  code!: string;

  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() branchId?: string;

  @ApiPropertyOptional({ minimum: 0, maximum: MANAGER_NEW_ADMISSION_LIMITS.AMOUNT_MAX })
  @Type(() => Number) @IsOptional() @IsInt() @Min(0) @Max(MANAGER_NEW_ADMISSION_LIMITS.AMOUNT_MAX)
  amountMinor?: number;
}
