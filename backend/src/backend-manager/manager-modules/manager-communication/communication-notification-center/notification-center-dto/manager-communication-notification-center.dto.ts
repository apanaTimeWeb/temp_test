// RESPONSIBILITY: Validated and sanitized DTOs for manager notification center.
// FLOW: controllers -> ValidationPipe -> DTO classes -> service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, ArrayNotEmpty, IsArray, IsBoolean, IsEmail, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

import {
  MANAGER_NOTIFICATION_CHANNELS,
  MANAGER_NOTIFICATION_CENTER_LIMITS,
  MANAGER_NOTIFICATION_PRIORITIES,
  MANAGER_NOTIFICATION_TARGET_ROLES,
  type ManagerNotificationChannel,
  type ManagerNotificationPriority,
  type ManagerNotificationTargetRole,
} from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-constants/manager-communication-notification-center.constants.js';
import { PaginationQueryDto } from '@/core/dto/pagination-query.dto.js';

function sanitizePlainText(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  return value.replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replaceAll(/<[^>]*>/g, '').trim();
}

export class ManagerNotificationCenterQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ enum: ['inbox', 'history'], default: 'inbox' })
  @IsOptional() @IsString() @IsIn(['inbox', 'history'])
  view?: 'inbox' | 'history';

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsString() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class ManagerNotificationMemberOptionsQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_NOTIFICATION_CENTER_LIMITS.SEARCH_MAX })
  @Transform(({ value }) => sanitizePlainText(value))
  @IsOptional() @IsString() @MaxLength(MANAGER_NOTIFICATION_CENTER_LIMITS.SEARCH_MAX)
  search?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: MANAGER_NOTIFICATION_CENTER_LIMITS.MEMBER_OPTIONS_LIMIT, default: MANAGER_NOTIFICATION_CENTER_LIMITS.MEMBER_OPTIONS_DEFAULT })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(MANAGER_NOTIFICATION_CENTER_LIMITS.MEMBER_OPTIONS_LIMIT)
  limit?: number;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsString() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class MarkManagerNotificationReadDto {
  @ApiPropertyOptional({ description: 'Set false to mark notification back as unread', default: true })
  @IsOptional() @IsBoolean()
  isRead?: boolean;
}

export class CreateManagerNotificationDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @IsUUID()
  branchId?: string;

  @ApiProperty({ maxLength: MANAGER_NOTIFICATION_CENTER_LIMITS.RECIPIENT_MAX })
  @Transform(({ value }) => sanitizePlainText(value))
  @IsString() @IsNotEmpty() @MaxLength(MANAGER_NOTIFICATION_CENTER_LIMITS.RECIPIENT_MAX)
  recipient!: string;

  @ApiProperty({ maxLength: MANAGER_NOTIFICATION_CENTER_LIMITS.TYPE_MAX })
  @Transform(({ value }) => sanitizePlainText(value))
  @IsString() @IsNotEmpty() @MaxLength(MANAGER_NOTIFICATION_CENTER_LIMITS.TYPE_MAX)
  type!: string;

  @ApiProperty({ enum: MANAGER_NOTIFICATION_CHANNELS })
  @IsString() @IsIn(MANAGER_NOTIFICATION_CHANNELS)
  channel!: ManagerNotificationChannel;

  @ApiProperty({ maxLength: MANAGER_NOTIFICATION_CENTER_LIMITS.MESSAGE_MAX })
  @Transform(({ value }) => sanitizePlainText(value))
  @IsString() @IsNotEmpty() @MaxLength(MANAGER_NOTIFICATION_CENTER_LIMITS.MESSAGE_MAX)
  message!: string;

  @ApiPropertyOptional({ enum: MANAGER_NOTIFICATION_PRIORITIES, default: 'MEDIUM' })
  @IsOptional() @IsString() @IsIn(MANAGER_NOTIFICATION_PRIORITIES)
  priority?: ManagerNotificationPriority;

  @ApiPropertyOptional({ enum: MANAGER_NOTIFICATION_TARGET_ROLES, isArray: true, default: ['MEMBER'] })
  @IsOptional() @IsArray() @ArrayNotEmpty() @ArrayMaxSize(MANAGER_NOTIFICATION_TARGET_ROLES.length)
  @IsIn(MANAGER_NOTIFICATION_TARGET_ROLES, { each: true })
  targetRoles?: ManagerNotificationTargetRole[];

  @ApiPropertyOptional({ maxLength: 32 })
  @Transform(({ value }) => sanitizePlainText(value))
  @IsOptional() @IsString() @MaxLength(32)
  recipientPhone?: string;

  @ApiPropertyOptional({ maxLength: 254 })
  @Transform(({ value }) => sanitizePlainText(value))
  @IsOptional() @IsEmail() @MaxLength(254)
  recipientEmail?: string;

  @ApiPropertyOptional({ maxLength: 512 })
  @Transform(({ value }) => sanitizePlainText(value))
  @IsOptional() @IsString() @MaxLength(512)
  deviceToken?: string;
}
