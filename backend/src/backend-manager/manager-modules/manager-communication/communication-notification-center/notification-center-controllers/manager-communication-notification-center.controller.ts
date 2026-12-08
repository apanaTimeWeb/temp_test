// RESPONSIBILITY: Query & Command controllers for manager notification center (Rule 48).
import { Controller, Get, Headers, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { MANAGER_NOTIFICATION_CENTER_RATE_TIERS } from '../notification-center-constants/manager-communication-notification-center.constants.ts';
import type { ManagerNotificationDomain } from '../notification-center-domain/manager-communication-notification-center.domain.ts';
import { ManagerNotificationCenterQueryDto } from '../notification-center-dto/manager-communication-notification-center.dto.ts';
import { ManagerCommunicationNotificationCenterService } from '../notification-center-services/manager-communication-notification-center.service.ts';

@ApiTags('Manager Communication - Notifications')
@Controller('api/v1/manager/communication/notifications')
export class ManagerCommunicationNotificationCenterQueryController {
  constructor(private readonly service: ManagerCommunicationNotificationCenterService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_NOTIFICATION_CENTER_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List branch notifications for manager' })
  @ApiHeader({ name: 'x-gym-id', required: true })
  listNotifications(
    @Headers('x-gym-id') gymId: string | undefined,
    @Query() query: ManagerNotificationCenterQueryDto,
  ): Promise<ApiSuccess<ManagerNotificationDomain[]>> {
    return this.service.listNotifications(gymId, query.branchId);
  }
}

@ApiTags('Manager Communication - Notifications')
@Controller('api/v1/manager/communication/notifications')
export class ManagerCommunicationNotificationCenterCommandController {
  constructor(private readonly service: ManagerCommunicationNotificationCenterService) {}

  @Patch(':id/read')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_NOTIFICATION_CENTER_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Mark a notification as read' })
  @ApiHeader({ name: 'x-gym-id', required: true })
  markRead(
    @Headers('x-gym-id') gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<ManagerNotificationDomain>> {
    return this.service.markRead(gymId, id);
  }

  @Post('clear-all')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_NOTIFICATION_CENTER_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Mark all branch notifications as read' })
  @ApiHeader({ name: 'x-gym-id', required: true })
  clearAll(
    @Headers('x-gym-id') gymId: string | undefined,
    @Query() query: ManagerNotificationCenterQueryDto,
  ): Promise<ApiSuccess<{ cleared: boolean }>> {
    return this.service.clearAll(gymId, query.branchId);
  }
}
