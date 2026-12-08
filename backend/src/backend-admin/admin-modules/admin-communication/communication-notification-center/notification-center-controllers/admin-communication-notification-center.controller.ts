// RESPONSIBILITY: Query & command controllers for persistent notification center (Rule 48).
import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_NOTIFICATION_CENTER_RATE_TIER } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-constants/admin-communication-notification-center.constants.js';
import type { AdminCommunicationNotificationDomain } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-domain/admin-communication-notification-center.domain.js';
import { AdminCommunicationNotificationCreateDto } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-dto/admin-communication-notification-center.dto.js';
import { AdminCommunicationNotificationCenterService } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-services/admin-communication-notification-center.service.js';

@ApiTags('Admin Communication - Notification Center')
@Controller('api/v1/admin/communication/notifications')
export class AdminCommunicationNotificationCenterQueryController {
  constructor(private readonly service: AdminCommunicationNotificationCenterService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_NOTIFICATION_CENTER_RATE_TIER)
  @ApiOperation({ summary: 'List persistent in-app notifications' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'priority', required: false })
  @ApiQuery({ name: 'unreadOnly', required: false })
  listNotifications(
    @Headers('x-library-id') gymId?: string,
    @Query('branchId') branchId?: string,
    @Query('category') category?: string,
    @Query('priority') priority?: string,
    @Query('unreadOnly') unreadOnly?: string,
  ): Promise<ApiSuccess<AdminCommunicationNotificationDomain[]>> {
    return this.service.listNotifications(gymId, branchId, category, priority, unreadOnly);
  }
}

@ApiTags('Admin Communication - Notification Center')
@Controller('api/v1/admin/communication/notifications')
export class AdminCommunicationNotificationCenterCommandController {
  constructor(private readonly service: AdminCommunicationNotificationCenterService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_NOTIFICATION_CENTER_RATE_TIER)
  @ApiOperation({ summary: 'Create a persistent notification item' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createNotification(
    @Headers('x-library-id') gymId: string | undefined,
    @Body() body: AdminCommunicationNotificationCreateDto,
  ): Promise<ApiSuccess<AdminCommunicationNotificationDomain>> {
    return this.service.createNotification(gymId, body);
  }

  @Patch('mark-all-read')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_NOTIFICATION_CENTER_RATE_TIER)
  @ApiOperation({ summary: 'Mark all unread notifications as read' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  markAllRead(
    @Headers('x-library-id') gymId: string | undefined,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<{ updatedCount: number }>> {
    return this.service.markAllRead(gymId, branchId);
  }

  @Patch(':id/read')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_NOTIFICATION_CENTER_RATE_TIER)
  @ApiOperation({ summary: 'Mark a single notification as read' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  markRead(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<AdminCommunicationNotificationDomain>> {
    return this.service.markRead(gymId, id);
  }
}
