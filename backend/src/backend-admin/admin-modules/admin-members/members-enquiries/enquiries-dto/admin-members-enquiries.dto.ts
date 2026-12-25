// RESPONSIBILITY: Request DTOs for member enquiries & follow-ups (Rule 37, Rule 116).
// FLOW: controllers | services -> admin-members-enquiries.dto.ts

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

import { IsIn, IsOptional, IsString, IsUUID, Matches, MaxLength, MinLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import { ENQUIRY_FORMATS, ENQUIRY_ISO_DATE_RE, ENQUIRY_PHONE_RE, ENQUIRY_STATUSES } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-constants/admin-members-enquiries.constants.js';

function normalizePhone(value: unknown): unknown {
  return typeof value === 'string' ? value.replace(/\s+/g, '') : value;
}

export class AdminMembersEnquiryCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  declare branchId: string;

  @ApiProperty({ example: 'Rohan Kulkarni', minLength: 2, maxLength: 120 })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  declare name: string;

  @ApiProperty({ example: '9876543210' })
  @Transform(({ value }: { value: unknown }) => normalizePhone(value))
  @IsString()
  @Matches(ENQUIRY_PHONE_RE, { message: 'Enter a valid 10-digit mobile number' })
  declare phone: string;

  @ApiPropertyOptional({ maxLength: 64 })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  declare preferredShift?: string;

  @ApiPropertyOptional({ maxLength: 64 })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  declare source?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  declare handledBy?: string;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  declare notes?: string;

  @ApiPropertyOptional({ example: '2026-11-01' })
  @IsOptional()
  @Matches(ENQUIRY_ISO_DATE_RE, { message: 'enquiryDate must be YYYY-MM-DD' })
  declare enquiryDate?: string;
}

export class AdminMembersEnquiryUpdateDto {
  @ApiPropertyOptional({ minLength: 2, maxLength: 120 })
  @IsOptional() @IsString() @MinLength(2) @MaxLength(120)
  declare name?: string;

  @ApiPropertyOptional({ example: '9876543210' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => normalizePhone(value))
  @IsString()
  @Matches(ENQUIRY_PHONE_RE, { message: 'Enter a valid 10-digit mobile number' })
  declare phone?: string;

  @ApiPropertyOptional({ maxLength: 64 })
  @IsOptional() @IsString() @MaxLength(64)
  declare preferredShift?: string;

  @ApiPropertyOptional({ maxLength: 64 })
  @IsOptional() @IsString() @MaxLength(64)
  declare source?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional() @IsString() @MaxLength(120)
  declare handledBy?: string;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional() @IsString() @MaxLength(2000)
  declare notes?: string;

  @ApiPropertyOptional({ example: '2026-11-01' })
  @IsOptional() @Matches(ENQUIRY_ISO_DATE_RE, { message: 'enquiryDate must be YYYY-MM-DD' })
  declare enquiryDate?: string;
}

export class AdminMembersEnquiryStatusUpdateDto {
  @ApiProperty({ enum: ENQUIRY_STATUSES })
  @IsIn(ENQUIRY_STATUSES)
  declare status: (typeof ENQUIRY_STATUSES)[number];

  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional() @IsString() @MaxLength(255)
  declare lostReason?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @IsUUID()
  declare convertedMemberId?: string;
}

export class AdminMembersEnquiryFollowUpDto {
  @ApiProperty({ example: '2026-11-05' })
  @Matches(ENQUIRY_ISO_DATE_RE, { message: 'followUpDate must be YYYY-MM-DD' })
  declare followUpDate: string;

  @ApiProperty({ minLength: 3, maxLength: 255 })
  @IsString() @MinLength(3) @MaxLength(255)
  declare remark: string;

  @ApiProperty({ example: 'Vikram Singh', minLength: 2, maxLength: 120 })
  @IsString() @MinLength(2) @MaxLength(120)
  declare byStaff: string;
}

export class AdminMembersEnquiriesListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @IsUUID()
  declare branchId?: string;

  @ApiPropertyOptional({ enum: ENQUIRY_STATUSES })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @IsIn(ENQUIRY_STATUSES)
  declare status?: (typeof ENQUIRY_STATUSES)[number];

  @ApiPropertyOptional({ enum: ENQUIRY_FORMATS })
  @IsOptional() @IsIn(ENQUIRY_FORMATS)
  declare format?: (typeof ENQUIRY_FORMATS)[number];

  @ApiPropertyOptional({ example: '' })
  @IsOptional() @IsString() @MaxLength(120)
  declare search?: string;
}
