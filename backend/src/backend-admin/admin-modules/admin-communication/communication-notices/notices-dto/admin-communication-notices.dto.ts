// RESPONSIBILITY: Validated DTOs with Swagger metadata for communication notices.
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';
import { IsArray, IsDateString, IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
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

export class AdminCommunicationNoticesListQueryDto extends PaginationQueryDto {}
