// RESPONSIBILITY: Validated DTOs with Swagger metadata for member complaints.
// FLOW: AdminCommunicationComplaintsCommandController | AdminCommunicationComplaintsQueryController | AdminCommunicationComplaintsService -> AdminCommunicationComplaintCreateDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

const cleanText = (v: unknown): unknown =>
  typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replace(/<[^>]*>/g, '').trim() : v;

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import {
  ADMIN_COMPLAINT_PRIORITY_VALUES,
  ADMIN_COMPLAINT_STATUS_VALUES,
} from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-constants/admin-communication-complaints.constants.js';

import type {
  AdminComplaintPriorityType,
  AdminComplaintStatusType,
} from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-domain/admin-communication-complaints.domain.js';

export class AdminCommunicationComplaintCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  branchId!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  memberId?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  anonymous?: boolean;

  @ApiProperty({ example: 'AC cooling not working in Hall A' })
  @Transform(({ value }) => cleanText(value))
  @IsString()
  @MaxLength(160)
  subject!: string;

  @ApiProperty({ example: 'Temperature stays above 28C after 2 PM.' })
  @Transform(({ value }) => cleanText(value))
  @IsString()
  @MaxLength(4000)
  description!: string;

  @ApiPropertyOptional({ enum: ADMIN_COMPLAINT_PRIORITY_VALUES })
  @IsOptional()
  @IsIn(ADMIN_COMPLAINT_PRIORITY_VALUES)
  priority?: AdminComplaintPriorityType;

  @ApiPropertyOptional({ example: 'HVAC & Cooling' })
  @Transform(({ value }) => cleanText(value))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  category?: string;

  @ApiPropertyOptional({ example: 'A-12' })
  @Transform(({ value }) => cleanText(value))
  @IsOptional()
  @IsString()
  @MaxLength(40)
  seatNumber?: string;

  @ApiPropertyOptional({ example: 'Rahul Sharma' })
  @Transform(({ value }) => cleanText(value))
  @IsOptional()
  @IsString()
  @MaxLength(120)
  studentName?: string;

  @ApiPropertyOptional({ example: '+919876543210' })
  @Transform(({ value }) => cleanText(value))
  @IsOptional()
  @IsString()
  @MaxLength(32)
  studentPhone?: string;
}

export class AdminCommunicationComplaintUpdateStatusDto {
  @ApiProperty({ enum: ADMIN_COMPLAINT_STATUS_VALUES })
  @IsIn(ADMIN_COMPLAINT_STATUS_VALUES)
  status!: AdminComplaintStatusType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isEscalatedToHq?: boolean;

  @ApiPropertyOptional({ description: 'Deprecated legacy hint; server always records verified JWT actorId on RESOLVED' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  resolvedBy?: string;

  @ApiPropertyOptional({ example: 'Technician cleaned filter and refilled refrigerant.' })
  @Transform(({ value }) => cleanText(value))
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  resolvedNote?: string;
}

export class AdminCommunicationComplaintsListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: ADMIN_COMPLAINT_STATUS_VALUES })
  @IsOptional()
  @IsIn(ADMIN_COMPLAINT_STATUS_VALUES)
  status?: AdminComplaintStatusType;

  @ApiPropertyOptional({ enum: ADMIN_COMPLAINT_PRIORITY_VALUES })
  @IsOptional()
  @IsIn(ADMIN_COMPLAINT_PRIORITY_VALUES)
  priority?: AdminComplaintPriorityType;

  @ApiPropertyOptional({ enum: ['true', 'false'] })
  @IsOptional()
  @IsIn(['true', 'false'])
  escalated?: 'true' | 'false';

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  declare format?: 'json' | 'rag';
}
