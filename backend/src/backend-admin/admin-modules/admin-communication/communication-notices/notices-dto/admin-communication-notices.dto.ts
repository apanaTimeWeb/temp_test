// RESPONSIBILITY: Validated DTOs with Swagger metadata for communication notices.
// FLOW: AdminCommunicationNoticesCommandController | AdminCommunicationNoticesQueryController | AdminCommunicationNoticesService -> AdminCommunicationNoticeCreateDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsArray, IsDateString, IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import { ADMIN_NOTICE_PRIORITY_VALUES } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-constants/admin-communication-notices.constants.js';

import type { AdminNoticePriorityType } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-domain/admin-communication-notices.domain.js';

export class AdminCommunicationNoticeCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  branchId!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  superadminNoticeId?: string;

  @ApiProperty({ example: 'Holiday Notice - Independence Day' })
  @IsString()
  @MaxLength(160)
  title!: string;

  @ApiProperty({ example: 'All study halls remain open on regular timings.' })
  @IsString()
  @MaxLength(4000)
  message!: string;

  @ApiProperty({ example: '2026-12-31' })
  @IsDateString()
  validTill!: string;

  @ApiPropertyOptional({ enum: ADMIN_NOTICE_PRIORITY_VALUES })
  @IsOptional()
  @IsIn(ADMIN_NOTICE_PRIORITY_VALUES)
  priority?: AdminNoticePriorityType;

  @ApiPropertyOptional({ example: ['WHATSAPP', 'EMAIL'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  channels?: string[];
}

export class AdminCommunicationNoticeUpdateDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(160)
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  message?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  validTill?: string;

  @ApiPropertyOptional({ enum: ADMIN_NOTICE_PRIORITY_VALUES })
  @IsOptional()
  @IsIn(ADMIN_NOTICE_PRIORITY_VALUES)
  priority?: AdminNoticePriorityType;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  channels?: string[];
}

export class AdminCommunicationNoticesListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: ADMIN_NOTICE_PRIORITY_VALUES })
  @IsOptional()
  @IsIn(ADMIN_NOTICE_PRIORITY_VALUES)
  priority?: AdminNoticePriorityType;

  @ApiPropertyOptional({ enum: ['true', 'false'] })
  @IsOptional()
  @IsIn(['true', 'false'])
  activeOnly?: 'true' | 'false';

  @ApiPropertyOptional({ description: 'Search by notice title, message, or branch name' })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  search?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  declare format?: 'json' | 'rag';
}
