// RESPONSIBILITY: Validated and sanitized DTOs aligned with live PG admin_members & alumni widths.
// FLOW: controllers -> ValidationPipe -> DTO classes -> service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsDateString, IsEmail, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';

import {
  MANAGER_MEMBERS_DIRECTORY_LIMITS,
  MANAGER_MEMBERS_DIRECTORY_STATUSES,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-constants/manager-members-directory.constants.js';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

function sanitizeOptional(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const clean = value.replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replaceAll(/<[^>]*>/g, '').trim();
  return clean.length > 0 ? clean : undefined;
}

function normalizeUpper(value: unknown): unknown {
  const clean = sanitizeOptional(value);
  return typeof clean === 'string' ? clean.toUpperCase() : clean;
}

export class ManagerMembersDirectoryListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() branchId?: string;
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() includeMemberId?: string;
  @ApiPropertyOptional({ enum: [...MANAGER_MEMBERS_DIRECTORY_STATUSES, 'ALL'] })
  @Transform(({ value }) => normalizeUpper(value)) @IsOptional() @IsIn([...MANAGER_MEMBERS_DIRECTORY_STATUSES, 'ALL']) status?: string;
  @ApiPropertyOptional({ maxLength: MANAGER_MEMBERS_DIRECTORY_LIMITS.SEARCH_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_MEMBERS_DIRECTORY_LIMITS.SEARCH_MAX) search?: string;
  @ApiPropertyOptional({ maxLength: 120 }) @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(120) plan?: string;
  @ApiPropertyOptional({ maxLength: 120 }) @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(120) shift?: string;
  @ApiPropertyOptional({ maxLength: 24 }) @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(24) gender?: string;
  @ApiPropertyOptional({ minimum: 0, maximum: 365 }) @Type(() => Number) @IsOptional() @IsInt() @Min(0) @Max(365) expiringWithinDays?: number;
  @ApiPropertyOptional({ example: '2026-01-01' }) @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) joinDateFrom?: string;
  @ApiPropertyOptional({ example: '2026-12-31' }) @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) joinDateTo?: string;
  @ApiPropertyOptional({ enum: ['json', 'rag'] }) @IsOptional() @IsIn(['json', 'rag']) format?: 'json' | 'rag';
}

export class UpdateManagerMemberStatusDto {
  @ApiProperty({ enum: MANAGER_MEMBERS_DIRECTORY_STATUSES })
  @Transform(({ value }) => normalizeUpper(value)) @IsIn(MANAGER_MEMBERS_DIRECTORY_STATUSES)
  status!: (typeof MANAGER_MEMBERS_DIRECTORY_STATUSES)[number];
  @ApiPropertyOptional() @IsOptional() @IsDateString() expiryDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() releaseSeat?: boolean;
}

export class UpdateManagerMemberProfileDto {
  @ApiPropertyOptional({ maxLength: MANAGER_MEMBERS_DIRECTORY_LIMITS.NAME_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_MEMBERS_DIRECTORY_LIMITS.NAME_MAX) name?: string;
  @ApiPropertyOptional({ maxLength: MANAGER_MEMBERS_DIRECTORY_LIMITS.PHONE_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_MEMBERS_DIRECTORY_LIMITS.PHONE_MAX) phone?: string;
  @ApiPropertyOptional({ maxLength: MANAGER_MEMBERS_DIRECTORY_LIMITS.EMAIL_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsEmail() @MaxLength(MANAGER_MEMBERS_DIRECTORY_LIMITS.EMAIL_MAX) email?: string;
  @ApiPropertyOptional({ maxLength: MANAGER_MEMBERS_DIRECTORY_LIMITS.ADDRESS_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_MEMBERS_DIRECTORY_LIMITS.ADDRESS_MAX) address?: string;
  @ApiPropertyOptional({ maxLength: MANAGER_MEMBERS_DIRECTORY_LIMITS.DEPARTMENT_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_MEMBERS_DIRECTORY_LIMITS.DEPARTMENT_MAX) department?: string;
  @ApiPropertyOptional() @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsDateString() dob?: string;
  @ApiPropertyOptional({ maxLength: MANAGER_MEMBERS_DIRECTORY_LIMITS.GENDER_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_MEMBERS_DIRECTORY_LIMITS.GENDER_MAX) gender?: string;
  @ApiPropertyOptional({ maxLength: MANAGER_MEMBERS_DIRECTORY_LIMITS.EMAIL_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_MEMBERS_DIRECTORY_LIMITS.EMAIL_MAX) guardian?: string;
  @ApiPropertyOptional({ maxLength: MANAGER_MEMBERS_DIRECTORY_LIMITS.EMAIL_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsEmail() @MaxLength(MANAGER_MEMBERS_DIRECTORY_LIMITS.EMAIL_MAX) parentEmail?: string;
  @ApiPropertyOptional({ maxLength: MANAGER_MEMBERS_DIRECTORY_LIMITS.PHONE_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_MEMBERS_DIRECTORY_LIMITS.PHONE_MAX) emergencyContact?: string;
  @ApiPropertyOptional() @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsDateString() expiryDate?: string;
  @ApiPropertyOptional({ maxLength: MANAGER_MEMBERS_DIRECTORY_LIMITS.CATEGORY_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_MEMBERS_DIRECTORY_LIMITS.CATEGORY_MAX) type?: string;
  @ApiPropertyOptional({ maxLength: 255 })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(255) shift?: string;
  @ApiPropertyOptional({ maxLength: 32 })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(32) seat?: string;
  @ApiPropertyOptional({ maxLength: 32 })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(32) locker?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() clearSeat?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() clearLocker?: boolean;
  @ApiPropertyOptional({ description: 'Acknowledge fee delta when upgrading plan/shift during profile edit (OPS-07).' })
  @IsOptional() @IsBoolean() acknowledgeFeeDelta?: boolean;
  @ApiPropertyOptional({ maxLength: 120 }) @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(120) college?: string;
  @ApiPropertyOptional({ maxLength: 120 }) @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(120) preparationFor?: string;
  @ApiPropertyOptional({ maxLength: 255 }) @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(255) remarks?: string;
  @ApiPropertyOptional({ maxLength: 120 }) @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(120) floor?: string;
  @ApiPropertyOptional({ enum: MANAGER_MEMBERS_DIRECTORY_STATUSES }) @Transform(({ value }) => normalizeUpper(value)) @IsOptional() @IsIn(MANAGER_MEMBERS_DIRECTORY_STATUSES) status?: (typeof MANAGER_MEMBERS_DIRECTORY_STATUSES)[number];
}

export class GraduateManagerMemberDto {
  @ApiProperty() @IsDateString() leftDate!: string;
  @ApiProperty({ maxLength: MANAGER_MEMBERS_DIRECTORY_LIMITS.DURATION_MAX })
  @Transform(({ value }) => sanitizeOptional(value) ?? '') @IsString() @IsNotEmpty() @MaxLength(MANAGER_MEMBERS_DIRECTORY_LIMITS.DURATION_MAX) duration!: string;
  @ApiProperty({ maxLength: MANAGER_MEMBERS_DIRECTORY_LIMITS.EXAM_MAX })
  @Transform(({ value }) => sanitizeOptional(value) ?? '') @IsString() @IsNotEmpty() @MaxLength(MANAGER_MEMBERS_DIRECTORY_LIMITS.EXAM_MAX) exam!: string;
  @ApiProperty({ maxLength: 64 })
  @Transform(({ value }) => sanitizeOptional(value) ?? '') @IsString() @IsNotEmpty() @MaxLength(64) currentStatus!: string;
  @ApiPropertyOptional({ maxLength: MANAGER_MEMBERS_DIRECTORY_LIMITS.DESIGNATION_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_MEMBERS_DIRECTORY_LIMITS.DESIGNATION_MAX) designation?: string;
  @ApiPropertyOptional({ maxLength: MANAGER_MEMBERS_DIRECTORY_LIMITS.TESTIMONIAL_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_MEMBERS_DIRECTORY_LIMITS.TESTIMONIAL_MAX) testimonial?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() releaseSeat?: boolean;
  @ApiPropertyOptional({ maxLength: 32 })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(32) depositSettlementStatus?: string;
  @ApiPropertyOptional({ minimum: 0, maximum: MANAGER_MEMBERS_DIRECTORY_LIMITS.MAX_DEPOSIT_MINOR })
  @Type(() => Number) @IsOptional() @IsInt() @Min(0) @Max(MANAGER_MEMBERS_DIRECTORY_LIMITS.MAX_DEPOSIT_MINOR) depositAmountMinor?: number;
}
