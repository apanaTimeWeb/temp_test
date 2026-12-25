// RESPONSIBILITY: Validated DTOs with strict boolean/format enums and Swagger metadata for notification center.
// FLOW: controllers | service -> admin-communication-notification-center.dto.ts

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import { ADMIN_NOTIFICATION_PRIORITY_VALUES } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-constants/admin-communication-notification-center.constants.js';

import type { AdminNotificationPriorityType } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-domain/admin-communication-notification-center.domain.js';

export class AdminCommunicationNotificationCreateDto {
  @ApiPropertyOptional({ format: 'uuid', description: 'Omit for library-wide notifications (admin/owner scope only)' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiProperty({ example: 'Fee Payment Overdue Alert', maxLength: 160 })
  @IsString()
  @MaxLength(160)
  title!: string;

  @ApiProperty({ example: '3 members have overdue monthly renewals.', maxLength: 4000 })
  @IsString()
  @MaxLength(4000)
  message!: string;

  @ApiPropertyOptional({ example: 'Finance', maxLength: 64 })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  category?: string;

  @ApiPropertyOptional({ enum: ADMIN_NOTIFICATION_PRIORITY_VALUES })
  @IsOptional()
  @IsIn(ADMIN_NOTIFICATION_PRIORITY_VALUES)
  priority?: AdminNotificationPriorityType;

  @ApiPropertyOptional({ example: 'bell', maxLength: 16 })
  @IsOptional()
  @IsString()
  @MaxLength(16)
  icon?: string;

  @ApiPropertyOptional({ example: '/admin/admin_finance/finance_payments', maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  actionLink?: string;
}

export class AdminCommunicationNotificationCenterListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ example: 'Finance', maxLength: 64 })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  category?: string;

  @ApiPropertyOptional({ enum: ADMIN_NOTIFICATION_PRIORITY_VALUES })
  @IsOptional()
  @IsIn(ADMIN_NOTIFICATION_PRIORITY_VALUES)
  priority?: AdminNotificationPriorityType;

  @ApiPropertyOptional({ enum: ['true', 'false'] })
  @IsOptional()
  @IsIn(['true', 'false'])
  highOnly?: 'true' | 'false';

  @ApiPropertyOptional({ enum: ['true', 'false'] })
  @IsOptional()
  @IsIn(['true', 'false'])
  unreadOnly?: 'true' | 'false';

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  declare format?: 'json' | 'rag';

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;
}

export class AdminNotificationMarkAllReadQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;
}
