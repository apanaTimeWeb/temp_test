// RESPONSIBILITY: Validated and sanitized DTOs aligned with live admin_complaints PG widths and enums (Rules 3, 37, 46, 95).
// FLOW: HTTP payload/query -> DTOs -> Controller -> Service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';
import { Type } from 'class-transformer';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import {
  MANAGER_COMPLAINTS_SUBJECT_MAX,
  MANAGER_COMPLAINT_PRIORITIES,
  MANAGER_COMPLAINT_STATUSES,
} from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-constants/manager-communication-complaints.constants.js';

import type {
  ManagerComplaintPriorityInput,
  ManagerComplaintStatusInput,
} from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-constants/manager-communication-complaints.constants.js';

function sanitizeText(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  return value.replace(/<[^>]*>/g, '').replace(/[\u0000-\u001F\u007F]/g, '').trim();
}

function normalizeUpper(value: unknown): unknown {
  return typeof value === 'string' ? value.trim().toUpperCase().replace(/-/g, '_') : value;
}

export class ManagerComplaintsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Optional branch UUID (403 if outside JWT branch scope)' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: MANAGER_COMPLAINT_STATUSES })
  @IsOptional()
  @Transform(({ value }) => normalizeUpper(value))
  @IsIn(MANAGER_COMPLAINT_STATUSES)
  status?: ManagerComplaintStatusInput;

  @ApiPropertyOptional({ maxLength: 64 })
  @IsOptional()
  @Transform(({ value }) => sanitizeText(value))
  @IsString()
  @MaxLength(64)
  category?: string;

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @Transform(({ value }) => sanitizeText(value))
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class ManagerComplaintKpisQueryDto {
  @ApiPropertyOptional({ description: 'Optional branch UUID (403 if outside JWT branch scope)' })
  @IsOptional()
  @IsUUID()
  branchId?: string;
}

export class ManagerComplaintMemberOptionsQueryDto {
  @ApiPropertyOptional({ description: 'Optional branch UUID (403 if outside JWT branch scope)' })
  @IsOptional() @IsUUID() branchId?: string;

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional() @Transform(({ value }) => sanitizeText(value)) @IsString() @MaxLength(100) search?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 100 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsString() @IsIn(['json', 'rag']) format?: 'json' | 'rag';
}

export class CreateManagerComplaintDto {
  @ApiPropertyOptional({ description: 'Optional branch UUID for library-scoped admin (JWT branch takes precedence)' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ description: 'Optional member UUID inside authenticated library/branch' })
  @IsOptional()
  @IsUUID()
  memberId?: string;

  @ApiPropertyOptional({ maxLength: 120, description: 'Optional walk-in complainant name when no memberId is selected' })
  @Transform(({ value }) => sanitizeText(value))
  @IsOptional()
  @IsString()
  @MaxLength(120)
  studentName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  anonymous?: boolean;

  @ApiProperty({ maxLength: MANAGER_COMPLAINTS_SUBJECT_MAX })
  @Transform(({ value }) => sanitizeText(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(MANAGER_COMPLAINTS_SUBJECT_MAX)
  subject!: string;

  @ApiProperty({ maxLength: 2000 })
  @Transform(({ value }) => sanitizeText(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  description!: string;

  @ApiPropertyOptional({ maxLength: 64 })
  @Transform(({ value }) => sanitizeText(value))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  category?: string;

  @ApiPropertyOptional({ enum: MANAGER_COMPLAINT_PRIORITIES })
  @IsOptional()
  @Transform(({ value }) => normalizeUpper(value))
  @IsIn(MANAGER_COMPLAINT_PRIORITIES)
  priority?: ManagerComplaintPriorityInput;

  @ApiPropertyOptional({ maxLength: 40 })
  @Transform(({ value }) => sanitizeText(value))
  @IsOptional()
  @IsString()
  @MaxLength(40)
  seatNumber?: string;

  @ApiPropertyOptional({ maxLength: 32 })
  @Transform(({ value }) => sanitizeText(value))
  @IsOptional()
  @IsString()
  @MaxLength(32)
  studentPhone?: string;
}

export class ResolveManagerComplaintDto {
  @ApiProperty({ enum: MANAGER_COMPLAINT_STATUSES })
  @Transform(({ value }) => normalizeUpper(value))
  @IsIn(MANAGER_COMPLAINT_STATUSES)
  status!: ManagerComplaintStatusInput;

  @ApiPropertyOptional({ maxLength: 1000 })
  @Transform(({ value }) => sanitizeText(value))
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  resolvedNote?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  escalateToHq?: boolean;

  @ApiPropertyOptional({ description: 'Optimistic concurrency revision guard' })
  @IsOptional() @Type(() => Number) @IsInt() @Min(0)
  expectedRevision?: number;

  @ApiPropertyOptional({ description: 'Request WhatsApp notification dispatch intent for non-anonymous complaint' })
  @IsOptional() @IsBoolean()
  notifyStudent?: boolean;
}
