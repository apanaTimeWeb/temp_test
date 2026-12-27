// RESPONSIBILITY: Validated and sanitized DTOs aligned with live PG alumni records schema.
// FLOW: controllers -> ValidationPipe -> DTO classes -> service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';

import { MANAGER_MEMBERS_ALUMNI_LIMITS } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-constants/manager-members-alumni.constants.js';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

function sanitizeOptional(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const clean = value
    .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replaceAll(/<[^>]*>/g, '')
    .trim();
  return clean.length > 0 ? clean : undefined;
}

export class ManagerMembersAlumniListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_MEMBERS_ALUMNI_LIMITS.SEARCH_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_MEMBERS_ALUMNI_LIMITS.SEARCH_MAX)
  search?: string;

  @ApiPropertyOptional({ description: '4-digit exit year filter (YYYY)' })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @Matches(/^\d{4}$/, { message: 'year must be a 4-digit year' })
  year?: string;

  @ApiPropertyOptional({ maxLength: 32 })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(32)
  status?: string;

  @ApiPropertyOptional({ enum: ['UPSC', 'Banking', 'CA', 'PSC', 'Technical'] })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsIn(['UPSC', 'Banking', 'CA', 'PSC', 'Technical'])
  examStatus?: 'UPSC' | 'Banking' | 'CA' | 'PSC' | 'Technical';

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class CreateManagerAlumniRecordDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  memberId!: string;

  @ApiProperty()
  @IsDateString()
  leftDate!: string;

  @ApiProperty({ maxLength: MANAGER_MEMBERS_ALUMNI_LIMITS.DURATION_MAX })
  @Transform(({ value }) => sanitizeOptional(value) ?? '')
  @IsString()
  @IsNotEmpty()
  @MaxLength(MANAGER_MEMBERS_ALUMNI_LIMITS.DURATION_MAX)
  duration!: string;

  @ApiProperty({ maxLength: MANAGER_MEMBERS_ALUMNI_LIMITS.EXAM_MAX })
  @Transform(({ value }) => sanitizeOptional(value) ?? '')
  @IsString()
  @IsNotEmpty()
  @MaxLength(MANAGER_MEMBERS_ALUMNI_LIMITS.EXAM_MAX)
  exam!: string;

  @ApiProperty({ maxLength: 64 })
  @Transform(({ value }) => sanitizeOptional(value) ?? '')
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  currentStatus!: string;

  @ApiPropertyOptional({ maxLength: MANAGER_MEMBERS_ALUMNI_LIMITS.DESIGNATION_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_MEMBERS_ALUMNI_LIMITS.DESIGNATION_MAX)
  designation?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_MEMBERS_ALUMNI_LIMITS.TESTIMONIAL_MAX })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_MEMBERS_ALUMNI_LIMITS.TESTIMONIAL_MAX)
  testimonial?: string;

  @ApiPropertyOptional({ maxLength: 32 })
  @Transform(({ value }) => sanitizeOptional(value))
  @IsOptional()
  @IsString()
  @MaxLength(32)
  depositSettlementStatus?: string;

  @ApiPropertyOptional({ minimum: 0, maximum: MANAGER_MEMBERS_ALUMNI_LIMITS.MAX_DEPOSIT_MINOR })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MANAGER_MEMBERS_ALUMNI_LIMITS.MAX_DEPOSIT_MINOR)
  depositAmountMinor?: number;
}
