// RESPONSIBILITY: Validated and sanitized DTOs for manager notification center.
// FLOW: controllers -> ValidationPipe -> DTO classes -> service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import {
  MANAGER_NOTIFICATION_CHANNELS,
  MANAGER_NOTIFICATION_CENTER_LIMITS,
  MANAGER_NOTIFICATION_PRIORITIES,
  type ManagerNotificationChannel,
  type ManagerNotificationPriority,
} from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-constants/manager-communication-notification-center.constants.js';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

function sanitizePlainText(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  return value
    .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replaceAll(/<[^>]*>/g, '')
    .trim();
}

export class ManagerNotificationCenterQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsString()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class CreateManagerNotificationDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiProperty({ maxLength: MANAGER_NOTIFICATION_CENTER_LIMITS.RECIPIENT_MAX })
  @Transform(({ value }) => sanitizePlainText(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(MANAGER_NOTIFICATION_CENTER_LIMITS.RECIPIENT_MAX)
  recipient!: string;

  @ApiProperty({ maxLength: MANAGER_NOTIFICATION_CENTER_LIMITS.TYPE_MAX })
  @Transform(({ value }) => sanitizePlainText(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(MANAGER_NOTIFICATION_CENTER_LIMITS.TYPE_MAX)
  type!: string;

  @ApiProperty({ enum: MANAGER_NOTIFICATION_CHANNELS })
  @IsString()
  @IsIn(MANAGER_NOTIFICATION_CHANNELS)
  channel!: ManagerNotificationChannel;

  @ApiProperty({ maxLength: MANAGER_NOTIFICATION_CENTER_LIMITS.MESSAGE_MAX })
  @Transform(({ value }) => sanitizePlainText(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(MANAGER_NOTIFICATION_CENTER_LIMITS.MESSAGE_MAX)
  message!: string;

  @ApiPropertyOptional({ enum: MANAGER_NOTIFICATION_PRIORITIES, default: 'MEDIUM' })
  @IsOptional()
  @IsString()
  @IsIn(MANAGER_NOTIFICATION_PRIORITIES)
  priority?: ManagerNotificationPriority;
}
