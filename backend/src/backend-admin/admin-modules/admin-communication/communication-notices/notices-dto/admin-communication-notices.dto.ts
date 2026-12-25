// RESPONSIBILITY: Validated DTOs with strict YYYY-MM-DD and Swagger metadata for communication notices.
// FLOW: controllers | service -> admin-communication-notices.dto.ts

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsISO8601, IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import {
  ADMIN_COMMUNICATION_NOTICES_DATE_RE,
  ADMIN_NOTICE_PRIORITY_VALUES,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-constants/admin-communication-notices.constants.js';

import type { AdminNoticePriorityType } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-domain/admin-communication-notices.domain.js';

export class AdminCommunicationNoticeCreateDto {
  @ApiPropertyOptional({ format: 'uuid', description: 'Omit or set audienceScope=ALL_BRANCHES for network-wide notices' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: ['ALL_BRANCHES', 'SINGLE_BRANCH'] })
  @IsOptional()
  @IsIn(['ALL_BRANCHES', 'SINGLE_BRANCH'])
  audienceScope?: 'ALL_BRANCHES' | 'SINGLE_BRANCH';

  @ApiProperty({ example: 'Holiday Notice - Independence Day', maxLength: 160 })
  @IsString()
  @MaxLength(160)
  title!: string;

  @ApiProperty({ example: 'All study halls remain open on regular timings.', maxLength: 4000 })
  @IsString()
  @MaxLength(4000)
  message!: string;

  @ApiProperty({ example: '2026-12-31', description: 'YYYY-MM-DD' })
  @Matches(ADMIN_COMMUNICATION_NOTICES_DATE_RE, { message: 'validTill must be YYYY-MM-DD' })
  validTill!: string;

  @ApiPropertyOptional({ enum: ADMIN_NOTICE_PRIORITY_VALUES })
  @IsOptional()
  @IsIn(ADMIN_NOTICE_PRIORITY_VALUES)
  priority?: AdminNoticePriorityType;

  @ApiPropertyOptional({ example: ['WHATSAPP', 'EMAIL'], type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MaxLength(24, { each: true })
  channels?: string[];

  @ApiPropertyOptional({ type: Boolean }) @IsOptional() @IsBoolean() isPinned?: boolean;
  @ApiPropertyOptional({ maxLength: 32 }) @IsOptional() @IsString() @MaxLength(32) status?: string;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsISO8601() publishAt?: string | null;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsISO8601() publishedAt?: string | null;
}

export class AdminCommunicationNoticeUpdateDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: ['ALL_BRANCHES', 'SINGLE_BRANCH'] })
  @IsOptional()
  @IsIn(['ALL_BRANCHES', 'SINGLE_BRANCH'])
  audienceScope?: 'ALL_BRANCHES' | 'SINGLE_BRANCH';

  @ApiPropertyOptional({ maxLength: 160 })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  title?: string;

  @ApiPropertyOptional({ maxLength: 4000 })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  message?: string;

  @ApiPropertyOptional({ example: '2026-12-31', description: 'YYYY-MM-DD' })
  @IsOptional()
  @Matches(ADMIN_COMMUNICATION_NOTICES_DATE_RE, { message: 'validTill must be YYYY-MM-DD' })
  validTill?: string;

  @ApiPropertyOptional({ enum: ADMIN_NOTICE_PRIORITY_VALUES })
  @IsOptional()
  @IsIn(ADMIN_NOTICE_PRIORITY_VALUES)
  priority?: AdminNoticePriorityType;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MaxLength(24, { each: true })
  channels?: string[];

  @ApiPropertyOptional({ type: Boolean }) @IsOptional() @IsBoolean() isPinned?: boolean;
  @ApiPropertyOptional({ maxLength: 32 }) @IsOptional() @IsString() @MaxLength(32) status?: string;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsISO8601() publishAt?: string | null;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsISO8601() publishedAt?: string | null;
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

  @ApiPropertyOptional({ description: 'Search by notice title, message, or branch name', maxLength: 160 })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  search?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  declare format?: 'json' | 'rag';
}
