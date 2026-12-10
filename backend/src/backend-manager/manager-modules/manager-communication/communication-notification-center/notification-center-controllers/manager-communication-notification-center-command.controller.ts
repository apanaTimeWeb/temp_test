// RESPONSIBILITY: Query & Command controllers for manager notification center (Rule 48).
// FLOW: HTTP request -> ManagerCommunicationNotificationCenterCommandController -> ManagerCommunicationNotificationCenterService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerCommunicationNotificationCenterListToRag } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-mappers/manager-communication-notification-center-rag.mapper.js';
import { MANAGER_NOTIFICATION_CENTER_RATE_TIERS } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-constants/manager-communication-notification-center.constants.js';
import { ManagerNotificationCenterQueryDto } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-dto/manager-communication-notification-center.dto.js';
import { ManagerCommunicationNotificationCenterService } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-services/manager-communication-notification-center.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerNotificationDomain } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-domain/manager-communication-notification-center.domain.js';

@ApiTags('Manager Communication - Notifications')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/communication/notifications')
export class ManagerCommunicationNotificationCenterCommandController {
  constructor(private readonly service: ManagerCommunicationNotificationCenterService) {}

  @Patch(':id/read')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_NOTIFICATION_CENTER_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Mark a notification as read' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  markRead(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<ManagerNotificationDomain>> {
    return this.service.markRead(libraryId, id);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post('clear-all')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_NOTIFICATION_CENTER_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Mark all branch notifications as read' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  clearAll(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerNotificationCenterQueryDto,
  ): Promise<ApiSuccess<{ cleared: boolean }>> {
    return this.service.clearAll(libraryId, query.branchId);
  }
}
