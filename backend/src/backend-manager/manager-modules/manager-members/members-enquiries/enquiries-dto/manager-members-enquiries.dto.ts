// RESPONSIBILITY: Validated and sanitized DTOs aligned with live PG admin_enquiries schemas.
// FLOW: controllers -> ValidationPipe -> DTO classes -> service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsDateString, IsIn, IsOptional, IsString, IsUUID, Matches, MaxLength, MinLength } from 'class-validator';

import {
  MANAGER_MEMBERS_ENQUIRIES_LIMITS,
  MANAGER_MEMBERS_ENQUIRY_PHONE_RE,
  MANAGER_MEMBERS_ENQUIRY_STATUSES,
} from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-constants/manager-members-enquiries.constants.js';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

function sanitizeOptional(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const clean = value.replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replaceAll(/<[^>]*>/g, '').trim();
  return clean.length > 0 ? clean : undefined;
}

function normalizePhone(value: unknown): unknown {
  return typeof value === 'string' ? value.replace(/\s+/g, '') : value;
}

function normalizeUpper(value: unknown): unknown {
  const clean = sanitizeOptional(value);
  return typeof clean === 'string' ? clean.toUpperCase() : clean;
}

export class ManagerEnquiriesListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() branchId?: string;
  @ApiPropertyOptional({ enum: [...MANAGER_MEMBERS_ENQUIRY_STATUSES, 'ALL'] })
  @Transform(({ value }) => normalizeUpper(value)) @IsOptional() @IsIn([...MANAGER_MEMBERS_ENQUIRY_STATUSES, 'ALL']) status?: string;
  @ApiPropertyOptional({ maxLength: MANAGER_MEMBERS_ENQUIRIES_LIMITS.SEARCH_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_MEMBERS_ENQUIRIES_LIMITS.SEARCH_MAX) search?: string;
  @ApiPropertyOptional({ description: 'Filter enquiries on or after YYYY-MM-DD' }) @IsOptional() @IsDateString() dateFrom?: string;
  @ApiPropertyOptional({ description: 'Filter enquiries on or before YYYY-MM-DD' }) @IsOptional() @IsDateString() dateTo?: string;
  @ApiPropertyOptional({ enum: ['json', 'rag'] }) @IsOptional() @IsIn(['json', 'rag']) format?: 'json' | 'rag';
}

export class CreateManagerEnquiryDto {
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() branchId?: string;
  @ApiProperty({ maxLength: MANAGER_MEMBERS_ENQUIRIES_LIMITS.NAME_MAX })
  @Transform(({ value }) => sanitizeOptional(value) ?? '') @IsString() @MinLength(2) @MaxLength(MANAGER_MEMBERS_ENQUIRIES_LIMITS.NAME_MAX) name!: string;
  @ApiProperty({ example: '9876543210' })
  @Transform(({ value }: { value: unknown }) => normalizePhone(value))
  @IsString()
  @Matches(MANAGER_MEMBERS_ENQUIRY_PHONE_RE, { message: 'Enter a valid 10-digit mobile number' })
  phone!: string;
  @ApiPropertyOptional({ maxLength: MANAGER_MEMBERS_ENQUIRIES_LIMITS.SHIFT_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_MEMBERS_ENQUIRIES_LIMITS.SHIFT_MAX) preferredShift?: string;
  @ApiPropertyOptional({ maxLength: MANAGER_MEMBERS_ENQUIRIES_LIMITS.SOURCE_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_MEMBERS_ENQUIRIES_LIMITS.SOURCE_MAX) source?: string;
  @ApiPropertyOptional({ maxLength: MANAGER_MEMBERS_ENQUIRIES_LIMITS.STAFF_NAME_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_MEMBERS_ENQUIRIES_LIMITS.STAFF_NAME_MAX) handledBy?: string;
  @ApiPropertyOptional({ maxLength: MANAGER_MEMBERS_ENQUIRIES_LIMITS.NOTES_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_MEMBERS_ENQUIRIES_LIMITS.NOTES_MAX) notes?: string;
}

export class AddManagerEnquiryFollowUpDto {
  @ApiProperty() @IsDateString() date!: string;
  @ApiProperty({ maxLength: MANAGER_MEMBERS_ENQUIRIES_LIMITS.NOTES_MAX })
  @Transform(({ value }) => sanitizeOptional(value) ?? '') @IsString() @MinLength(3) @MaxLength(MANAGER_MEMBERS_ENQUIRIES_LIMITS.NOTES_MAX) remark!: string;
  @ApiPropertyOptional({ maxLength: MANAGER_MEMBERS_ENQUIRIES_LIMITS.STAFF_NAME_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_MEMBERS_ENQUIRIES_LIMITS.STAFF_NAME_MAX) byStaffName?: string;
}

export class UpdateManagerEnquiryStatusDto {
  @ApiProperty({ enum: MANAGER_MEMBERS_ENQUIRY_STATUSES })
  @Transform(({ value }) => normalizeUpper(value)) @IsIn(MANAGER_MEMBERS_ENQUIRY_STATUSES)
  status!: (typeof MANAGER_MEMBERS_ENQUIRY_STATUSES)[number];
  @ApiPropertyOptional({ maxLength: MANAGER_MEMBERS_ENQUIRIES_LIMITS.REASON_MAX })
  @Transform(({ value }) => sanitizeOptional(value)) @IsOptional() @IsString() @MaxLength(MANAGER_MEMBERS_ENQUIRIES_LIMITS.REASON_MAX) reason?: string;
}

export class BulkDeleteManagerEnquiriesDto {
  @ApiProperty({ type: [String] })
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(MANAGER_MEMBERS_ENQUIRIES_LIMITS.BULK_DELETE_MAX) @IsUUID(undefined, { each: true })
  ids!: string[];
}
