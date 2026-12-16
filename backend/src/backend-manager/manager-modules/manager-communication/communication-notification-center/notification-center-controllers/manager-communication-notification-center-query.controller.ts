// RESPONSIBILITY: Query & Command controllers for manager notification center (Rule 48).
// FLOW: HTTP request -> ManagerCommunicationNotificationCenterQueryController -> ManagerCommunicationNotificationCenterService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerCommunicationNotificationCenterListToRag } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-mappers/manager-communication-notification-center-rag.mapper.js';
import { MANAGER_NOTIFICATION_CENTER_RATE_TIERS } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-constants/manager-communication-notification-center.constants.js';
import { ManagerNotificationCenterQueryDto } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-dto/manager-communication-notification-center.dto.js';
import { ManagerCommunicationNotificationCenterService } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-services/manager-communication-notification-center.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerNotificationDomain } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-domain/manager-communication-notification-center.domain.js';

@ApiTags('Manager Communication - Notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/communication/notifications')
export class ManagerCommunicationNotificationCenterQueryController {
  constructor(private readonly service: ManagerCommunicationNotificationCenterService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_NOTIFICATION_CENTER_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List branch notifications for manager' })
  async listNotifications(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerNotificationCenterQueryDto,
  ): Promise<ApiSuccess<ManagerNotificationDomain[]> | unknown> {
    const res = await this.service.listNotifications(libraryId, query.branchId, query);
    if (query.format === 'rag') {
      return mapManagerCommunicationNotificationCenterListToRag(res.data);
    }
    return res;
  }

  @Get('member-options')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_NOTIFICATION_CENTER_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List branch member options for notification broadcast composition' })
  listMemberOptions(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerNotificationCenterQueryDto,
  ) {
    return this.service.listMemberOptions(libraryId, query.branchId);
  }

  @Get('quick-templates')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_NOTIFICATION_CENTER_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List active message templates for quick notification composition' })
  listQuickTemplates(
    @ManagerTenantId() libraryId: string | undefined,
  ) {
    return this.service.listQuickTemplates(libraryId);
  }
}
