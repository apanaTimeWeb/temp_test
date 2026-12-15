// RESPONSIBILITY: Validated DTOs with Swagger metadata for notification center.
// FLOW: AdminCommunicationNotificationCenterCommandController | AdminCommunicationNotificationCenterQueryController | AdminCommunicationNotificationCenterService -> AdminCommunicationNotificationCreateDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

import { ADMIN_NOTIFICATION_PRIORITY_VALUES } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-constants/admin-communication-notification-center.constants.js';

import type { AdminNotificationPriorityType } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-domain/admin-communication-notification-center.domain.js';

export class AdminCommunicationNotificationCreateDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  branchId!: string;

  @ApiProperty({ example: 'Fee Payment Overdue Alert' })
  @IsString()
  @MaxLength(160)
  title!: string;

  @ApiProperty({ example: '3 members have overdue monthly renewals.' })
  @IsString()
  @MaxLength(4000)
  message!: string;

  @ApiPropertyOptional({ example: 'Finance' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  category?: string;

  @ApiPropertyOptional({ enum: ADMIN_NOTIFICATION_PRIORITY_VALUES })
  @IsOptional()
  @IsIn(ADMIN_NOTIFICATION_PRIORITY_VALUES)
  priority?: AdminNotificationPriorityType;

  @ApiPropertyOptional({ example: '💰' })
  @IsOptional()
  @IsString()
  @MaxLength(16)
  icon?: string;

  @ApiPropertyOptional({ example: '/admin/admin_finance/finance_payments' })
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

  @ApiPropertyOptional({ example: 'Finance' })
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

  @ApiPropertyOptional({ example: 'true' })
  @IsOptional()
  @IsString()
  @MaxLength(16)
  unreadOnly?: string;

  @ApiPropertyOptional({ example: 'rag' })
  @IsOptional()
  @IsString()
  @MaxLength(16)
  format?: string;
  @ApiPropertyOptional({ example: '' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;
}
