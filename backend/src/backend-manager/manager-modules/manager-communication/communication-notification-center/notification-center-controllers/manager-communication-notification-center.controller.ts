// RESPONSIBILITY: Query & Command controllers for manager notification center (Rule 48).
import { Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ManagerTenantId } from '../../../../manager-core/manager-decorators/manager-tenant-id.decorator.ts';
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
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listNotifications(
    @ManagerTenantId() gymId: string | undefined,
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
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  markRead(
    @ManagerTenantId() gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<ManagerNotificationDomain>> {
    return this.service.markRead(gymId, id);
  }

  @Post('clear-all')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_NOTIFICATION_CENTER_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Mark all branch notifications as read' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  clearAll(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerNotificationCenterQueryDto,
  ): Promise<ApiSuccess<{ cleared: boolean }>> {
    return this.service.clearAll(gymId, query.branchId);
  }
}
